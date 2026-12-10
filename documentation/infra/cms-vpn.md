# CMS VPN access

Content managers reach the Drupal CMS through an AWS Client VPN. Drupal has no public access. This page covers how the VPN is set up and how to give and remove access.

The decisions behind this setup are in the [CMS sign-in and network access ADR](../wiki/product/decisions/adr/2026-11-04-cms-sign-in-and-network-access.md).

## How it works

- The CMS runs in **infra-staging** (AWS account 317380566348) and **prod** (AWS account 315341936575), each in that environment's existing VPC. The infrastructure code is in `infra/cms`.
- Drupal runs in its own ECS cluster, behind an internal load balancer. There is no public load balancer.
- Only two things can reach Drupal's load balancer: the frontend service, which reads content from Drupal's API, and VPN users.
- VPN users can reach Drupal and the VPC's DNS resolver. They can't reach the API, databases, or any other service in the VPC.
- Drupal's hostname resolves only inside the VPC, through a Route 53 private hosted zone:

  | Environment | Hostname |
  | --- | --- |
  | infra-staging | `cms.staging.simpler.grants.gov` |
  | prod | `cms.simpler.grants.gov` |

- Only traffic for the VPC goes through the VPN (split tunnel). Users' other internet traffic stays on their own connection.
- Each person signs in to the VPN with their own client certificate, then signs in to Drupal with their own Drupal account and MFA.
- Every VPN connection is logged to the CloudWatch log group `/aws/client-vpn/cms-<environment>-vpn`.

## Certificates

Each environment has its own certificate authority (CA), created with [easy-rsa](https://github.com/OpenVPN/easy-rsa). A client certificate issued by the infra-staging CA can't connect to the prod VPN, so giving someone infra-staging access doesn't give them prod access.

The CA issues two certificates that are imported into ACM in the environment's account. `infra/cms/service` looks them up by domain, so they must exist before it can be applied:

| Environment | VPN server certificate | Client CA certificate |
| --- | --- | --- |
| infra-staging | `vpn-server.cms.staging.simpler.grants.gov` | `vpn-client-ca.cms.staging.simpler.grants.gov` |
| prod | `vpn-server.cms.simpler.grants.gov` | `vpn-client-ca.cms.simpler.grants.gov` |

- The **server certificate** is what the VPN endpoint presents to clients.
- The **client CA certificate** is a client certificate issued by the CA and imported with the CA certificate as its chain. The VPN trusts any client certificate issued by the same CA. This follows the AWS guide [Mutual authentication](https://docs.aws.amazon.com/vpn/latest/clientvpn-admin/mutual.html), and means the CA's private key never goes into ACM.

### Where the CA lives

Each environment's whole easy-rsa PKI directory (the CA key, the issued certificates, and the index used for revocation) is stored as a gzipped tar, base64-encoded, in AWS Secrets Manager in that environment's account:

| Environment | Secret |
| --- | --- |
| infra-staging | `cms-infra-staging-vpn-ca` |
| prod | `cms-prod-vpn-ca` |

Whoever can read this secret can issue VPN access to that environment. Never commit the PKI or keep a copy after you're done with it.

To work with the CA, restore the PKI to a new, private directory:

```bash
mkdir -m 700 cms-vpn && cd cms-vpn
aws secretsmanager get-secret-value --secret-id cms-<environment>-vpn-ca \
  --query SecretString --output text | base64 -d | tar xz
export EASYRSA_PKI="$PWD/pki"
```

Issuing or revoking a certificate changes the PKI, so after either one, save it back and delete the local copy:

```bash
tar czf - pki | base64 | aws secretsmanager put-secret-value \
  --secret-id cms-<environment>-vpn-ca --secret-string file:///dev/stdin
cd .. && rm -rf cms-vpn
```

### Set up a new environment

1. Create the CA and the two certificates in a new, private directory:

   ```bash
   export EASYRSA_PKI="$PWD/pki" EASYRSA_BATCH=1
   easyrsa init-pki
   EASYRSA_REQ_CN="Simpler Grants CMS <environment> VPN CA" easyrsa build-ca nopass
   easyrsa --san=DNS:vpn-server.<domain> build-server-full vpn-server.<domain> nopass
   easyrsa build-client-full vpn-client-ca.<domain> nopass
   easyrsa gen-crl
   ```

2. Import both certificates into ACM:

   ```bash
   for name in vpn-server.<domain> vpn-client-ca.<domain>; do
     aws acm import-certificate \
       --certificate fileb://pki/issued/$name.crt \
       --private-key fileb://pki/private/$name.key \
       --certificate-chain fileb://pki/ca.crt
   done
   ```

3. Store the PKI in a new secret, then delete the local copy:

   ```bash
   tar czf - pki | base64 | aws secretsmanager create-secret --name cms-<environment>-vpn-ca \
     --description "easy-rsa PKI for the CMS <environment> VPN. Grants VPN access. See documentation/infra/cms-vpn.md" \
     --secret-string file:///dev/stdin
   ```

The certificates expire after 825 days and the CA after 10 years. Renew a certificate with `easyrsa renew`, then re-import it into ACM with `--certificate-arn` so the ARN stays the same.

## Give someone VPN access

Give VPN access at the same time as the person's Drupal account, after their access request is approved.

1. Restore the PKI (see [Where the CA lives](#where-the-ca-lives)) and issue a client certificate for the person, using their email as the common name. Each person gets their own certificate. Never share one.

   ```bash
   easyrsa build-client-full <email> nopass
   ```

2. Save the PKI back to Secrets Manager.
3. Download the VPN client configuration:

   ```bash
   aws ec2 export-client-vpn-client-configuration \
     --client-vpn-endpoint-id "$(terraform -chdir=infra/cms/service output -raw vpn_endpoint_id)" \
     --output text > cms-<environment>.ovpn
   ```

4. Add the person's certificate (`pki/issued/<email>.crt`) and private key (`pki/private/<email>.key`) to the file, in `<cert>` and `<key>` blocks.
5. Send them the file through a secure channel, point them to the [AWS VPN Client](https://aws.amazon.com/vpn/client-vpn-download/), and delete your local copies.

## Remove someone's VPN access

Remove VPN access at the same time as the person's Drupal account.

1. Restore the PKI, revoke the person's certificate, and generate a new certificate revocation list:

   ```bash
   easyrsa revoke <email>
   easyrsa gen-crl
   ```

2. Save the PKI back to Secrets Manager.
3. Import the list into the VPN endpoint:

   ```bash
   aws ec2 import-client-vpn-client-certificate-revocation-list \
     --client-vpn-endpoint-id <endpoint id> \
     --certificate-revocation-list file://pki/crl.pem
   ```

4. End any open sessions for that person with `aws ec2 terminate-client-vpn-connections`.

The revocation list isn't managed in Terraform, so running Terraform doesn't change it. A revocation list expires after 180 days by default, and the VPN then rejects every client, so generate and import a new one before then.
