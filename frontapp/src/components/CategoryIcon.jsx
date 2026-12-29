import { Footprints, Headphones, House, LayoutGrid, Laptop, Shirt, Sofa, Tag } from "lucide-react";

/* Lucide line icons for the product category filters. Unknown categories get a tag icon. */
const ICONS = {
  all: LayoutGrid,
  electronics: Laptop,
  fashion: Shirt,
  shoes: Footprints,
  accessories: Headphones,
  home: House,
  furniture: Sofa
};

const CategoryIcon = ({ name = "", size = 24 }) => {
  const Icon = ICONS[name.toLowerCase()] || Tag;
  return <Icon size={size} strokeWidth={1.8} aria-hidden="true" focusable="false" />;
};

export default CategoryIcon;
