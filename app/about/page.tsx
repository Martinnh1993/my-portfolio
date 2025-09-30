import { title } from "@/components/primitives";
import {Image} from "@heroui/image";

export default function AboutPage() {
  return (
    <div>
      <h1 className={title()}>About</h1>

      <Image
      alt="HeroUI hero Image with delay"
      height={200}
      src="/me.jpg"
     
    />
    </div>
  );
}
