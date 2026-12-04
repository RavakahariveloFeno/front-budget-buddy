import { BrainCircuit, CalendarClock, ShoppingCart, Wallet, type LucideIcon } from "lucide-react";

export interface AuthSlide {
  icon: LucideIcon;
  title: string;
  description: string;
}

/** Slides de présentation affichées sur les pages de connexion et d'inscription. */
export const AUTH_SLIDES: AuthSlide[] = [
  {
    icon: Wallet,
    title: "Vos finances, activité par activité",
    description:
      "Suivez revenus, dépenses, budgets, prêts et investissements pour chacune de vos activités, avec un tableau de bord et des soldes toujours à jour.",
  },
  {
    icon: BrainCircuit,
    title: "Pilgo Intelligence",
    description:
      "Détectez les anomalies, anticipez vos dépenses, simulez vos budgets et comprenez vos habitudes financières grâce à l'analyse statistique.",
  },
  {
    icon: ShoppingCart,
    title: "Gestion de vente",
    description:
      "Produits, stock, clients et factures : gérez vos ventes au même endroit que vos finances.",
  },
  {
    icon: CalendarClock,
    title: "Planning, Kanban & calendrier",
    description:
      "Organisez vos tâches et jalons en planning ou en Kanban, planifiez vos événements et automatisez rappels et actions.",
  },
];
