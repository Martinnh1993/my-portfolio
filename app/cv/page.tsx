import CvTimeline from "@/components/cv/cvTimeline";
import { title } from "@/components/primitives";

export default function CvPage() {
  return (
    <div>
      <h1 className={title()}>Career Timeline</h1>
      <CvTimeline />
    </div>
  );
}
