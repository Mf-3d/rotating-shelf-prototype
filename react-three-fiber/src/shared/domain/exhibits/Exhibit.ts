export type ExhibitType =
  | "application"
  | "mmd"
  | "game"
  | "library";

export type Exhibit = {
  id: string;
  title: string;
  description?: string;
  type?: ExhibitType;

  iconPath: string;

  models: {
    rotatingShelf?: string;
    gallery?: string;
    detail?: string;
  };
};