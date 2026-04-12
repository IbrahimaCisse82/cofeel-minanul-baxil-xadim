import { memo } from "react";

export const StepBar = memo(function StepBar({
  collectorOk,
  supervisorOk,
}: {
  collectorOk: boolean;
  supervisorOk: boolean;
}) {
  return (
    <div className="steps">
      <div className="sstep">
        <div className={`sdot ${collectorOk ? "sdone" : "sact"}`}>
          {collectorOk ? "✓" : "1"}
        </div>
        <div className="sl">Collecteur</div>
      </div>
      <div className={`sline${collectorOk ? " done" : ""}`} />
      <div className="sstep">
        <div
          className={`sdot ${supervisorOk ? "sdone" : collectorOk ? "sact" : "sidle"}`}
        >
          {supervisorOk ? "✓" : "2"}
        </div>
        <div className="sl">Superviseur</div>
      </div>
      <div className={`sline${supervisorOk ? " done" : ""}`} />
      <div className="sstep">
        <div className={`sdot ${supervisorOk ? "sdone" : "sidle"}`}>
          {supervisorOk ? "✓" : "3"}
        </div>
        <div className="sl">Finalisé</div>
      </div>
    </div>
  );
});
