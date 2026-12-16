import * as core from "@actions/core";
import fs from "fs";
interface Result {
  domainName: string;
  startDate: Date;
  startDaysAgo: number;
  expireDate: Date;
  expireDaysLeft: number;
  inUse: boolean;
  status: string;
}

interface DomainResult {
  domainName: string;
  allResults: Result[];
  latestResult?: Result;
  inUse?: Result;
  warning?: Boolean;
}

const mainACM = async () => {
  const data = fs.readFileSync("certificates.json");
  const certs = JSON.parse(data);

  //console.dir({ certs });

  const errors = [];
  const domainResults: Record<string, DomainResult> = {};

  for (const cert of certs.CertificateSummaryList) {
    try {
      if (["ISSUED", "EXPIRED"].indexOf(cert.Status) > -1 || cert.InUse) {
        const expDate = new Date(cert.NotAfter);
        const expireDate = expDate.toString();
        const remainingDays = Math.floor(
          (expDate - new Date()) / (24 * 60 * 60 * 1000),
        );

        const stDate = new Date(cert.NotBefore);
        const startDate = stDate.toString();
        const daysOld = Math.floor(
          (new Date() - stDate) / (24 * 60 * 60 * 1000),
        );

        if (!Object.keys(domainResults).includes(cert.DomainName)) {
          const domainResult: DomainResult = {
            domainName: cert.DomainName,
            allResults: [],
            latestResult: undefined,
            inUse: undefined,
          };
          domainResults[cert.DomainName] = domainResult;
        }

        const result: Result = {
          domainName: cert.DomainName,
          startDate: cert.NotBefore,
          startDaysAgo: daysOld,
          expireDate: cert.NotAfter,
          expireDaysLeft: remainingDays,
          inUse: cert.InUse,
          status: cert.Status,
        };
        const domainResult = domainResults[cert.DomainName];
        domainResult.allResults.push(result);

        if (result.startDaysAgo < 0) {
          core.warning(
            `Future start date, skipping, ${result.domainName}, ${result.startDate}`,
          );
        }

        if (
          (domainResult.latestResult == null ||
            result.startDaysAgo < domainResult.latestResult.startDaysAgo) &&
          result.startDaysAgo > 0
        ) {
          domainResult.latestResult = result;
        }
        domainResult.inUse = result.inUse ? result : domainResult.inUse;
      } else {
        core.info(
          `Skipping cert for ${cert.DomainName} due to status, ${cert.Status}, in use: ${cert.InUse}`,
        );
      }
    } catch (e) {
      errors.push({ error: e, cert });
      console.error(e);
      core.setFailed(`Error encountered: ${e}`);
    }
  }

  Object.keys(domainResults).forEach((domain) => {
    const domainResult = domainResults[domain];
    const latest = domainResult.latestResult;
    const inUse = domainResult.inUse;
    //console.log("domain", domain);
    core.info(
      JSON.stringify({ domain, latest, count: domainResult.allResults.length }),
    );

    if (!latest?.inUse && latest?.expireDaysLeft > 0) {
      domainResult.warning = true;
      if (inUse?.expireDaysLeft < 5) {
        core.warning(
          `${domain}, not in use, must be switched in before expiration of original cert, days left: ${inUse?.expireDaysLeft}, expiration date: ${inUse?.expireDate}`,
        );
      }
    }
    if (latest?.inUse && latest?.expireDaysLeft < 10) {
      domainResult.warning = true;
      core.setFailed(
        `${domain}, ${latest?.expireDaysLeft < 0 ? "EXPIRED" : "expiring soon"} status: ${latest?.status}, days left: ${latest?.expireDaysLeft}, in use: ${latest?.inUse}, expiration date: ${latest?.expireDate}`,
      );
    }
  });

  if (errors.length > 0) {
    core.setFailed("Had errors checking certificates for issues:");
    for (const error of errors) {
      console.dir(error);
    }
  }
};

mainACM();
