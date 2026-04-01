# Biblioteca de Contenido / Media Manager — Feature 3 (Backend Completado ✅)

## 📋 ESTADO DE IMPLEMENTACIÓN

### ✅ BACKEND COMPLETADO

| Componente | Estado | Archivo |
|------------|--------|---------|
| Modelos de BD | ✅ | `shared/models/media-library.ts` |
| Servicio | ✅ | `server/services/mediaLibraryService.ts` |
| Rutas API | ✅ | `server/routes/media-library.ts` |
| Registro en server | ✅ | `server/index.ts` |

### ⏳ FRONTEND PENDIENTE

| Componente | Estado | Archivo |
|------------|--------|---------|
| Hook use-media-library | ⏳ | `hooks/use-media-library.ts` |
| Componente MediaLibrary | ⏳ | `components/media-library.tsx` |
| Componente MediaUploader | ⏳ | `components/media-uploader.tsx` |
| Página /biblioteca | ⏳ | `app/biblioteca/page.tsx` |

---

## 🗄️ BASE DE DATOS

### Tablas Creadas

#### `user_media_library`
Almacena todos los archivos multimedia de los usuarios.

**Columnas principales:**
- `id`, `userId` - Identificadores
- `fileName`, `originalName`, `fileUrl`, `thumbnailUrl` - Información del archivo
- `fileType`, `fileSize`, `mimeType` - Tipo y tamaño
- `width`, `height`, `duration` - Dimensiones
- `collectionId`, `collectionName` - Organización
- `tags`, `aiDescription`, `aiTags`, `aiColors`, `aiObjects` - Metadata de IA
- `usageCount`, `lastUsedAt` - Uso del archivo
- `isPublic`, `isFavorite`, `isArchived` - Estado
- `source`, `sourceUrl` - Fuente del archivo

#### `media_collections`
Colecciones/folders para organizar archivos.

**Columnas:**
- `id`, `userId` - Identificadores
- `name`, `description` - Información de la colección
- `coverImageId` - Imagen de portada
- `fileCount` - Contador de archivos
- `color` - Color del folder

---

## 🔌 ENDPOINTS API

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/media-library` | Obtener archivos con filtros |
| GET | `/api/media-library/stats` | Estadísticas de uso |
| GET | `/api/media-library/collections` | Obtener colecciones |
| POST | `/api/media-library/collections` | Crear colección |
| PUT | `/api/media-library/:id` | Actualizar metadata |
| DELETE | `/api/media-library/:id` | Archivar archivo |
| DELETE | `/api/media-library/collections/:id` | Eliminar colección |

**Nota:** El endpoint de upload se implementará usando el middleware existente de express-fileupload.

---

## 🎯 CARACTERÍSTICAS DEL SERVICIO

### MediaLibraryService

**Métodos principales:**

```typescript
// Registrar nuevo archivo
addMedia(media: {...})

// Obtener archivos con filtros
getMediaFiles(userId, filters?: MediaFilters)

// Obtener archivo por ID
getMediaById(mediaId, userId)

// Actualizar metadata
updateMedia(mediaId, userId, updates)

// Incrementar contador de uso
incrementUsage(mediaId)

// Archivar archivo (soft delete)
deleteMedia(mediaId, userId)

// Analizar imagen con IA
analyzeImageWithAI(imageUrl)

// Obtener colecciones
getCollections(userId)

// Crear colección
createCollection(userId, name, description?, color?)

// Actualizar colección
updateCollection(collectionId, userId, updates)

// Eliminar colección
deleteCollection(collectionId, userId)

// Estadísticas
getMediaStats(userId)
```

### Filtros Disponibles

```typescript
interface MediaFilters {
  fileType?: "image" | "video" | "gif" | "other";
  collectionId?: string;
  tags?: string[];
  isFavorite?: boolean;
  isArchived?: boolean;
  searchQuery?: string;
  sortBy?: "createdAt" | "fileName" | "fileSize" | "usageCount";
  sortOrder?: "asc" | "desc";
}
```

---

## 🤖 ANÁLISIS DE IMÁGENES CON IA

El servicio incluye análisis automático de imágenes usando GPT-4 Vision:

```typescript
const analysis = await mediaLibraryService.analyzeImageWithAI(imageUrl);
// Retorna: { description, tags, colors, objects }
```

**Características:**
- Descripción automática en español
- Tags relevantes (5-10)
- Colores dominantes detectados
- Objetos principales identificados

**Requiere:** `OPENAI_API_KEY` configurada en `.env`

---

## 📊 ESTADÍSTICAS

El endpoint `/api/media-library/stats` retorna:

```json
{
  "totalFiles": 42,
  "totalSize": 125000000,
  "imageCount": 35,
  "videoCount": 7,
  "favoriteCount": 12,
  "collectionCount": 5
}
```

---

## 🚀 PRÓXIMOS PASOS (FRONTEND)

### 1. Hook use-media-library
```typescript
const { files, collections, stats, uploadFile, updateMedia, deleteMedia } = useMediaLibrary();
```

### 2. Componente MediaLibrary
- Vista de grilla de archivos
- Filtros por tipo, colección, tags
- Búsqueda por nombre/descripción
- Selección múltiple
- Drag & drop a colecciones

### 3. Componente MediaUploader
- Drag & drop de archivos
- Upload múltiple
- Barra de progreso
- Vista previa de imágenes/videos

### 4. Página /biblioteca
- Layout principal con sidebar de colecciones
- Área principal con grilla de archivos
- Botón de subir archivos
- Estadísticas de uso

---

## 🔗 INTEGRACIÓN CON OTROS FEATURES

### Con Content Planner
- Seleccionar imágenes de la biblioteca al crear posts
- Sugerir imágenes basadas en el tipo de contenido

### Con Generación de Contenido IA
- Usar imágenes de la biblioteca como contexto visual
- Analizar imágenes para generar captions relevantes

### Con Notificaciones
- Notificar cuando se completa un upload
- Alertar si se alcanza el límite de storage

---

## 📝 NOTAS TÉCNICAS

### Almacenamiento de Archivos
- Los archivos se almacenan en el servicio configurado en `upload/handler.ts`
- Soporta Google Cloud Storage o almacenamiento local
- Las URLs se guardan en la BD para acceso rápido

### Optimización
- Índices en BD para búsquedas rápidas
- Paginación implementada (límite 100 por defecto)
- Contador de uso para identificar archivos populares

### Seguridad
- CSRF token en todas las mutaciones
- Autenticación requerida en todos los endpoints
- Validación de userId en cada operación
- Soft delete (archivar) en lugar de delete físico

---

**Fecha de Implementación Backend:** 30 de marzo de 2026  
**Estado Backend:** ✅ **COMPLETADO**  
**Estado Frontend:** ⏳ **PENDIENTE**  
**Servidor:** ✅ Corriendo en `http://localhost:5000`
