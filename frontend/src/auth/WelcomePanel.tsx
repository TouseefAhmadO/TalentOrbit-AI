import { CalendarDays, Check, Sparkles, Star } from "lucide-react";
import { useState } from "react";
import { Brand } from "../shared/Brand";
import { milestones } from "./constants";
import "./welcome.css";

function PipelinePreview() {
  const [stage, setStage] = useState(2);
  return (
    <div className="orbit-scene">
      <div className="orbit-lines" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
        <i />
      </div>
      <div
        className="sample-profile"
        role="group"
        aria-label="Sample hiring pipeline"
      >
        <div className="sample-person">
          <b>AM</b>
          <div>
            Aria Morgan<small>Product Designer</small>
          </div>
          <Star aria-hidden="true" />
        </div>
        <div className="sample-stages">
          {milestones.map((name, index) => (
            <button
              key={name}
              aria-label={name}
              type="button"
              aria-pressed={stage === index}
              className={index <= stage ? "reached" : ""}
              onClick={() => setStage(index)}
            >
              <span>{index < stage ? <Check /> : index + 1}</span>
              {name}
            </button>
          ))}
        </div>
      </div>
      <span className="satellite">
        <Sparkles />
      </span>
      <span className="satellite">
        <CalendarDays />
      </span>
    </div>
  );
}

export function WelcomePanel() {
  return (
    <div className="welcome">
      <Brand />
      <div className="pitch">
        <h1>
          Your hiring,
          <br /> <i>in orbit.</i>
        </h1>
        <p>
          Track candidates, schedule interviews, and move from application to
          offer in one workspace.
        </p>
      </div>
      <PipelinePreview />
    </div>
  );
}
