import "./globals.css";

export const metadata = {
  title: "Daymark — Student Planner",
  description: "A calmer way to stay on top of classes, assignments, and study time.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
