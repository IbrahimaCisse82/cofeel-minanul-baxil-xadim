import { memo } from "react";
import { useTranslation } from "react-i18next";

export const StepBar = memo(function StepBar({
  collectorOk,
  supervisorOk,
}: {
  collectorOk: boolean;
  supervisorOk: boolean;
}) {
  const { t } = useTranslation();
  return (
    <div className="steps">
      <div className="sstep">
        <div className={`sdot ${collectorOk ? "sdone" : "sact"}`}>
          {collectorOk ? "✓" : "1"}
        </div>
        <div className="sl">{t("steps.collector")}</div>
      </div>
      <div className={`sline${collectorOk ? " done" : ""}`} />
      <div className="sstep">
        <div
          className={`sdot ${supervisorOk ? "sdone" : collectorOk ? "sact" : "sidle"}`}
        >
          {supervisorOk ? "✓" : "2"}
        </div>
        <div className="sl">{t("steps.supervisor")}</div>
      </div>
      <div className={`sline${supervisorOk ? " done" : ""}`} />
      <div className="sstep">
        <div className={`sdot ${supervisorOk ? "sdone" : "sidle"}`}>
          {supervisorOk ? "✓" : "3"}
        </div>
        <div className="sl">{t("steps.final")}</div>
      </div>
    </div>
  );
});
