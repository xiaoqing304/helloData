export const navigationItems = [
  {
    name: "分析工具",
    path: "/analysis",
    sideItems: [
      {
        name: "Explore",
        path: "/explore",
        icon: "compass"
      },
      {
        name: "Dashboard",
        icon: "dashboard"
      },
      {
        name: "Cohort",
        path: "/cohort",
        icon: "team"
      },
      {
        name: "Metric",
        path: "/metric",
        icon: "calculator"
      },
      {
        name: "Funnel",
        path: "/funnel",
        icon: "funnel-plot"
      },
      {
        name: "Setting",
        path: "/meta",
        icon: "setting",
        iconThem: "outline"
      },
      {
        name: "Help",
        href: "https://thor.p1staff.com/thor/docs/index.html",
        icon: "question-circle"
      }
    ]
  },
  {
    name: "画像分析",
    path: "/crowd",
    sideItems: []
  },
  {
    name: "用户人群分析",
    path: "/crowd-user-analysis",
    sideItems: []
  },
  {
    name: "用户人群管理",
    path: "/crowd-user-management",
    sideItems: []
  },
  // {
  //   name: "用户画像标签管理",
  //   path: "/user-portrait-tag-management",
  //   sideItems: []
  // },
  // {
  //   name: "用户行为数据管理",
  //   path: "/user-behavior-data-management",
  //   sideItems: []
  // }
];
