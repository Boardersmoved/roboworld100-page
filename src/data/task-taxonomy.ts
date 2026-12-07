import tasks from "./tasks.json";
import { filterKey } from "../lib/filter-key";

const legacyCategoryLabels = ["Basic motion", "Dynamic", "Articulated", "Precision", "Deformable", "Tool use", "Memory", "Large-range", "Long-horizon", "Physical interactions"];
export const categories = tasks.categories.map((name, index) => ({ name, label: name, key: filterKey(legacyCategoryLabels[index]), code: `T${index + 1}` }));

export const platforms = [
  { name: "Tianji", label: "Tianji", image: "tianji", dimensions: 16, cameras: "Fixed · Wrist ×2" },
  { name: "ALOHA", label: "ALOHA", image: "aloha", dimensions: 14, cameras: "Fixed · Wrist ×2" },
  { name: "Flexiv", label: "Flexiv", image: "flexiv", dimensions: 16, cameras: "Wrist ×2" },
  { name: "UMI Single", label: "UMI Single", image: "umi", dimensions: 10, cameras: "Wrist" },
  { name: "Astribot", label: "Astribot T1", image: "astribot", dimensions: 25, cameras: "Floating · Wrist ×2" },
  { name: "Gripper", label: "DAS Gripper", image: "gripper", dimensions: 20, cameras: "Wrist ×2" },
  { name: "Finger", label: "Finger", image: "finger", dimensions: 20, cameras: "Floating · Wrist ×2" },
  { name: "Ego", label: "Ego", image: "ego", dimensions: 57, cameras: "Floating" },
  { name: "Simulation", label: "Simulator", image: "simulator", dimensions: 14, cameras: "Fixed · Wrist ×2" },
].map(platform => ({ ...platform, key: filterKey(platform.name), count: tasks.entries.filter(task => task.platform === platform.name).length }));
