import {
  Activity,
  CalendarCheck,
  Dribbble,
  Heart,
  Map as MapIcon,
  Smile,
  Trophy,
  Users,
} from "lucide-react";

export const infoBusiness = {
  name: "business.name",
  slogan: "business.slogan",
  shortDescription: "business.shortDescription",
  longDescription: "business.longDescription",

  mission: "business.mission",
  vision: "business.vision",
  values: [
    {
      title: "business.values.passion.title",
      description: "business.values.passion.description",
      icon: Heart,
    },
    {
      title: "business.values.accessibility.title",
      description: "business.values.accessibility.description",
      icon: Users,
    },
    {
      title: "business.values.community.title",
      description: "business.values.community.description",
      icon: Smile,
    },
    {
      title: "business.values.innovation.title",
      description: "business.values.innovation.description",
      icon: Activity,
    },
  ],

  benefits: [
    {
      title: "business.benefits.findNearby.title",
      description: "business.benefits.findNearby.description",
      icon: MapIcon,
    },
    {
      title: "business.benefits.reserveFields.title",
      description: "business.benefits.reserveFields.description",
      icon: CalendarCheck,
    },
    {
      title: "business.benefits.joinTournaments.title",
      description: "business.benefits.joinTournaments.description",
      icon: Trophy,
    },
    {
      title: "business.benefits.connectPlayers.title",
      description: "business.benefits.connectPlayers.description",
      icon: Dribbble,
    },
  ],

  foundingYear: 2024,

  team: [
    {
      name: "business.team.paulo.name",
      role: "business.team.paulo.role",
      bio: "business.team.paulo.bio",
      image: "https://github.com/paulospiguel.png",
    },
  ],

  socialMedia: {
    instagram: "https://instagram.com/jogabola.app",
    twitter: "https://twitter.com/jogabola",
    facebook: "https://facebook.com/jogabola.app",
    linkedin: "https://linkedin.com/in/paulo-spiguel/",
    youtube: "https://youtube.com/jogabola.app",
  },

  contact: {
    email: "contato@jogabola.app",
    phone: "+55 xxx xxx xxx",
  },
};
