import {
  Leaf, Utensils, Pill, Footprints, Stethoscope, Heart, PawPrint, Droplet,
  Moon, Scissors, Syringe, Bath, Bone, Camera, Thermometer, Activity,
  BriefcaseMedical, Sparkles, Clock, type LucideIcon,
} from "lucide-react";

// iOS SF Symbol name → web icon. Fallback = paw.
const MAP: Record<string, LucideIcon> = {
  "leaf.fill": Leaf, leaf: Leaf,
  "fork.knife": Utensils,
  "pills.fill": Pill, pills: Pill, pill: Pill,
  "figure.walk": Footprints,
  "cross.case.fill": BriefcaseMedical, "cross.case": BriefcaseMedical, stethoscope: Stethoscope,
  "heart.fill": Heart, heart: Heart,
  "pawprint.fill": PawPrint, pawprint: PawPrint,
  "drop.fill": Droplet, drop: Droplet,
  "moon.fill": Moon, moon: Moon,
  scissors: Scissors,
  syringe: Syringe,
  "bathtub.fill": Bath, bath: Bath,
  bone: Bone,
  "camera.fill": Camera, camera: Camera,
  thermometer: Thermometer,
  "waveform.path.ecg": Activity, sparkles: Sparkles, clock: Clock,
};

export function LogIcon({
  name, className, style,
}: { name: string; className?: string; style?: React.CSSProperties }) {
  const Icon = MAP[name] ?? PawPrint;
  return <Icon className={className} style={style} />;
}
