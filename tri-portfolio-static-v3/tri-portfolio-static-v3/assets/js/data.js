/* =========================================================
   DỮ LIỆU TRANG WEB (CHỈ CẦN SỬA FILE NÀY ĐỂ ĐỔI DỰ ÁN)
   ========================================================= */

window.PORTFOLIO_DATA = {
  brandMark: "TRÍ // DEV",
  ownerEmail: "tringuyentheon@gmail.com",
  introStorageKey: "tri_intro_seen_v1",

  // Cấu hình thời gian màn hình Intro (mili-giây)
  introConfig: {
    durationMs: 2200,
    pauseBeforePopMs: 250,
    popDurationMs: 320,
    exitDurationMs: 650
  },

  // Danh sách dự án ở mục 03 — Project & Product Showcase
  projects: [
    {
      id: "rlc",
      code: "RLC",
      tag: "GAME SERVER",
      title: "Minecraft Dregora Server",
      category: "Game Server",
      role: "Server Admin",
      stack: "Java/Force",
      quote: "Cấu hình và vận hành server modpack nặng ổn định cho nhóm bạn chơi chung.",
      description:
        "Server: zenith.pikamc.vn:25113 ; Yêu cầu : Minecraft ver 1.12.2 , Modpack : Dregora 1.1.2b",
      metric: "60 FPS",
      year: "2026",
      cover: null,
      link: null
    },
    {
      id: "atd",
      code: "ATD",
      tag: "DESKTOP APP",
      title: "Agent Tìm đường",
      category: "Ứng dụng desktop",
      role: "Thiết kế & lập trình",
      stack: "C# · .NET ",
      quote: "Giải và trực quan hóa bài toán tìm đường từ dữ liệu đồ thị do người dùng nhập vào.",
      description:
        "Ứng dụng desktop xây dựng bằng C# cho phép người dùng nhập bài toán/đồ thị tùy ý và tìm đường đi ngắn nhất hoặc hợp lệ bằng các thuật toán tìm kiếm trong AI như BFS, DFS, UCS (Uniform Cost Search)...(đang làm...)",
      metric: "< 40 MB",
      year: "2025",
      cover: null,
      link: null
    }
  ]
};
