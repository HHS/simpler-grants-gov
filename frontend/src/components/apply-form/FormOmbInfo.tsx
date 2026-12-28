import { getConfiguredDayJs } from "src/utils/dateUtil";

import { useTranslations } from "next-intl";

export default function FormOmbInfo({
  ombNumber,
  expirationDate,
}: {
  ombNumber?: string | null;
  expirationDate?: string | null;
}) {
  const t = useTranslations("Application.applyForm");
  if (!ombNumber && !expirationDate) return null;

  return (
    <div className="display-flex flex-wrap">
      {ombNumber && (
        <span className="margin-right-4">
          <strong>{t("ombNumber")}</strong> {ombNumber}
        </span>
      )}
      {expirationDate && (
        <span>
          <strong>{t("expirationDate")}</strong>{" "}
          {getConfiguredDayJs()(expirationDate).format("MM/DD/YYYY")}
        </span>
      )}
    </div>
  );
}
