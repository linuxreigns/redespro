import Link from "next/link";

export default function NotFound() {
  return (
    <div style={{
      fontFamily: "system-ui, sans-serif",
      margin: 0,
      padding: "2rem",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      minHeight: "100vh",
      backgroundColor: "#fff",
      color: "#000"
    }}>
      <h1 style={{
        fontSize: "4rem",
        fontWeight: "bold",
        marginBottom: "1rem",
        marginTop: 0
      }}>
        404
      </h1>
      <p style={{
        fontSize: "1.5rem",
        marginBottom: "2rem",
        color: "#666"
      }}>
        Página no encontrada
      </p>
      <Link
        href="/"
        style={{
          color: "#2563eb",
          textDecoration: "underline",
          fontSize: "1.125rem"
        }}
      >
        Volver al inicio
      </Link>
    </div>
  );
}
