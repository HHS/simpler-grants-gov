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

  const daysResults = daysLeftGather(domainResults, [
    Number.POSITIVE_INFINITY,
    60,
    30,
    14,
    7,
    0,
  ]);
  reportByDays(daysResults);

  if (errors.length > 0) {
    core.setFailed("Had errors checking certificates for issues:");
    for (const error of errors) {
      console.dir(error);
    }
  }
};

const daysLeftGather = (
  domainResults: Record<string, DomainResult>,
  dayBuckets: number[],
): Record<number, DomainResult[]> => {
  const daysResults: Record<number, DomainResult[]> = {};

  const buckets = [...dayBuckets].sort((a, b) => a - b);
  Object.keys(domainResults).forEach((domain) => {
    const result = domainResults[domain];
    let priorDays = Number.NEGATIVE_INFINITY;
    buckets.forEach((days: number) => {
      if (!daysResults[days]) {
        daysResults[days] = [];
      }

      if (
        result.inUse &&
        result.inUse?.expireDaysLeft <= days &&
        result.inUse?.expireDaysLeft > priorDays
      ) {
        daysResults[days].push(result);
      }

      priorDays = days;
    });
  });

  return daysResults;
};

const reportByDays = (domainResults: Record<number, DomainResult[]>) => {
  core.info("\n===============");
  core.info("Summary report:");
  core.info("---------------");
  Object.keys(domainResults)
    .map(Number)
    .sort((a, b) => b - a)
    .forEach((days: Number) => {
      if (days !== Number.POSITIVE_INFINITY) {
        core.info(`Expire inside ${days} days`);
      } else {
        core.info(`Expire further in the future`);
      }
      const results = domainResults[days];

      if (results.length === 0) {
        core.info("\tNone");
      }
      results.forEach((domainResult) => {
        const formattedDays = domainResult.inUse?.expireDaysLeft
          .toString()
          .padStart(3, " ");

        if (domainResult.inUse?.expireDaysLeft <= 5) {
          core.warning(`\t${formattedDays} days: ${domainResult.domainName}`);
        } else if (domainResult.inUse?.expireDaysLeft <= 14) {
          core.warning(`\t${formattedDays} days: ${domainResult.domainName}`);
        } else {
          core.info(`\t${formattedDays} days: ${domainResult.domainName}`);
        }
      });
    });
};

mainACM();
