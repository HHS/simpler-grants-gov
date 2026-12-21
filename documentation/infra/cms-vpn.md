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

Each environment has its own certificate authority (CA), created with [easy-rsa](https://github.com/OpenVPN/easy-rsa) 3.2. A client certificate issued by the infra-staging CA can't connect to the prod VPN, so giving someone infra-staging access doesn't give them prod access.

The CA issues two certificates that are imported into ACM in the environment's account. `infra/cms/service` looks them up by domain, so they must exist before it can be applied:

| Environment | VPN server certificate | Client CA certificate |
| --- | --- | --- |
| infra-staging | `vpn-server.cms.staging.simpler.grants.gov` | `vpn-client-ca.cms.staging.simpler.grants.gov` |
| prod | `vpn-server.cms.simpler.grants.gov` | `vpn-client-ca.cms.simpler.grants.gov` |

- The **server certificate** is what the VPN endpoint presents to clients.
- The **client CA certificate** is a client certificate issued by the CA and imported with the CA certificate as its chain. The VPN trusts any client certificate issued by the same CA. This follows the AWS guide [Mutual authentication](https://docs.aws.amazon.com/vpn/latest/clientvpn-admin/mutual.html), and means the CA's private key never goes into ACM.

### Expiry

| What | Lasts | Renew with |
| --- | --- | --- |
| Certificate revocation list | 180 days | `bin/cms-vpn-access renew-crl <environment>` |
| Server and client CA certificates | 825 days | `bin/cms-vpn-access renew-certs <environment>` |
| CA | 10 years | Set up a new CA and reissue everyone's access |

**When the revocation list expires, the VPN rejects every client.** Renew it at least every 180 days. Each run of `bin/cms-vpn-access` prints the new list's expiry date.

### Where the CA lives

Each environment's easy-rsa PKI directory is stored as a gzipped tar, base64-encoded, in AWS Secrets Manager in that environment's account:

| Environment | Secret |
| --- | --- |
| infra-staging | `cms-infra-staging-vpn-ca` |
| prod | `cms-prod-vpn-ca` |

The secret holds the CA key, the server and client CA keys (needed to renew those certificates), everyone's certificates, and the index used for revocation. It doesn't hold anyone's private key: those only exist in the VPN profile sent to that person. Whoever can read the secret can issue VPN access to that environment.

Each person adds about 1 KB, so a secret has room for about 40 people. Past that, `bin/cms-vpn-access` refuses to save and the CA needs to move to a KMS-encrypted S3 object.

Always change the CA through `bin/cms-vpn-access`. It restores the CA into a temporary directory, saves it back, and deletes the directory when it exits. Only one person should run it at a time per environment, because a second, concurrent run would overwrite the first one's save.

## Before you start

- Sign in to the environment's AWS account, for example `export AWS_PROFILE=<profile for account 317380566348>` for infra-staging.
- Install easy-rsa 3.2 (`brew install easy-rsa`) and make sure `easyrsa` is on your `PATH`.
- Run the commands from the repository root.

## Give someone VPN access

Give VPN access at the same time as the person's Drupal account, after their access request is approved. Each person gets their own certificate. Never share one.

```bash
bin/cms-vpn-access issue <environment> <email>
```

This writes `cms-<environment>-<email>.ovpn` to the current directory. It contains the person's certificate and private key. Send it to them through a secure channel, point them to the [AWS VPN Client](https://aws.amazon.com/vpn/client-vpn-download/), and then delete it.

## Remove someone's VPN access

Remove VPN access at the same time as the person's Drupal account.

```bash
bin/cms-vpn-access revoke <environment> <email>
```

This revokes the person's certificate, imports the new revocation list into the VPN endpoint, and ends their open sessions.

The revocation list isn't managed in Terraform, so running Terraform doesn't change it.

## Set up a new environment

1. Create the CA and the two certificates in a new, private directory:

   ```bash
   mkdir -m 700 cms-vpn-setup && cd cms-vpn-setup
   export EASYRSA_PKI="$PWD/pki" EASYRSA_BATCH=1 EASYRSA_TEXT_OFF=1
   easyrsa init-pki
   EASYRSA_REQ_CN="Simpler Grants CMS <environment> VPN CA" easyrsa build-ca nopass
   easyrsa --san=DNS:vpn-server.<domain> build-server-full vpn-server.<domain> nopass
   easyrsa build-client-full vpn-client-ca.<domain> nopass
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
   rm -rf pki/inline pki/vars.example
   tar czf - pki | base64 > ca.b64
   aws secretsmanager create-secret --name cms-<environment>-vpn-ca \
     --description "easy-rsa PKI for the CMS <environment> VPN. Grants VPN access. See documentation/infra/cms-vpn.md" \
     --secret-string file://ca.b64
   cd .. && rm -rf cms-vpn-setup
   ```

4. Apply `infra/cms/service`, which creates the VPN endpoint. Then import the first revocation list:

   ```bash
   bin/cms-vpn-access renew-crl <environment>
   ```
