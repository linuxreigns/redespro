import { AppLayout } from "@/components/app-layout";
import { MediaLibrary } from "@/components/media-library";

// Force dynamic rendering (requires providers)
export const dynamic = 'force-dynamic';



export default function BibliotecaPage() {
  return (
    <AppLayout>
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Biblioteca de Contenido</h1>
        <p className="text-muted-foreground mt-1">
          Gestiona tus imágenes, videos y archivos multimedia
        </p>
      </div>
      <MediaLibrary />
    </AppLayout>
  );
}
