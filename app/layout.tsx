export const metadata = {
  title: "????? ????? ??? ????",
  description: "???? ????? ???? ???? ???? ?? ?????? (WebM)",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body style={{
        margin: 0,
        fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif",
        background: "#0f172a",
        color: "#e2e8f0"
      }}>
        {children}
      </body>
    </html>
  );
}
