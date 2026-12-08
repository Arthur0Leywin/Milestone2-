import "./globals.css";
import { TaskProvider } from "./contexts/TaskContext";

export const metadata = {
  title: "Daymark — Student Planner",
  description: "A calmer way to stay on top of classes, assignments, and study time.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body><TaskProvider>{children}</TaskProvider></body>
    </html>
  );
}
