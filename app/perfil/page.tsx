"use client"


import { AppLayout } from "@/components/app-layout"
import { AuthGuard } from "@/components/auth-guard"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { useOnboarding } from "@/lib/onboarding-context"
import { useState, useEffect } from "react"
import { toast } from "sonner"
import { Save, Building2, Target, MessageSquare, Palette } from "lucide-react"

// Force dynamic rendering (requires providers)
export const dynamic = 'force-dynamic';


export default function PerfilPage() {
  const { data, updateFullProfile } = useOnboarding()
  
  const [businessName, setBusinessName] = useState(data.businessName)
  const [businessType, setBusinessType] = useState(data.businessProfile.businessType)
  const [businessDescription, setBusinessDescription] = useState(data.businessProfile.businessDescription)
  const [city, setCity] = useState(data.businessProfile.city)
  const [objective, setObjective] = useState(data.businessProfile.objective)
  const [whatsappActive, setWhatsappActive] = useState(data.businessProfile.whatsappActive)
  const [tone, setTone] = useState(data.brandRules.tone)
  const [ctaPreference, setCtaPreference] = useState(data.brandRules.ctaPreference)
  const [excludedWords, setExcludedWords] = useState(data.brandRules.excludedWords.join(", "))
  
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setBusinessName(data.businessName)
    setBusinessType(data.businessProfile.businessType)
    setBusinessDescription(data.businessProfile.businessDescription)
    setCity(data.businessProfile.city)
    setObjective(data.businessProfile.objective)
    setWhatsappActive(data.businessProfile.whatsappActive)
    setTone(data.brandRules.tone)
    setCtaPreference(data.brandRules.ctaPreference)
    setExcludedWords(data.brandRules.excludedWords.join(", "))
  }, [data])

  const handleSave = async () => {
    setSaving(true)
    try {
      updateFullProfile({
        businessName,
        businessProfile: {
          businessType,
          businessDescription,
          city,
          objective,
          whatsappActive,
        },
        brandRules: {
          tone,
          ctaPreference,
          excludedWords: excludedWords.split(",").map(w => w.trim()).filter(Boolean),
        },
      })
      
      toast.success("Perfil actualizado correctamente")
    } catch (error) {
      toast.error("Error al guardar los cambios")
    } finally {
      setSaving(false)
    }
  }

  const businessTypes = [
    { value: "restaurante", label: "Restaurante / Cafetería" },
    { value: "tienda", label: "Tienda / Retail" },
    { value: "servicios", label: "Servicios profesionales" },
    { value: "belleza", label: "Belleza / Estética" },
    { value: "salud", label: "Salud / Bienestar" },
    { value: "educacion", label: "Educación / Cursos" },
    { value: "inmobiliaria", label: "Inmobiliaria" },
    { value: "otro", label: "Otro" },
  ]

  return (
    <AuthGuard>
      <AppLayout>
        <div className="max-w-3xl mx-auto space-y-6">
          <div>
            <h1 className="text-2xl font-bold">Mi Perfil</h1>
            <p className="text-muted-foreground">
              Actualiza la información de tu negocio y preferencias de contenido
            </p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5" />
                Información del Negocio
              </CardTitle>
              <CardDescription>
                Datos básicos de tu empresa
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="businessName">Nombre del negocio</Label>
                <Input
                  id="businessName"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="Ej: Mi Cafetería"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="businessType">Tipo de negocio</Label>
                <Select value={businessType} onValueChange={setBusinessType}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona el tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    {businessTypes.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="businessDescription">Descripción del negocio</Label>
                <Textarea
                  id="businessDescription"
                  value={businessDescription}
                  onChange={(e) => setBusinessDescription(e.target.value)}
                  placeholder="Describe brevemente tu negocio..."
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="city">Ciudad</Label>
                <Input
                  id="city"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Ej: Ciudad de Panamá"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                Objetivo Principal
              </CardTitle>
              <CardDescription>
                ¿Qué quieres lograr con tus redes sociales?
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Objetivo</Label>
                <Select value={objective} onValueChange={(v) => setObjective(v as typeof objective)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="mensajes">Recibir más mensajes de clientes</SelectItem>
                    <SelectItem value="visitas">Aumentar visitas a mi local/web</SelectItem>
                    <SelectItem value="ventas">Generar más ventas directas</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>WhatsApp activo</Label>
                  <p className="text-sm text-muted-foreground">
                    ¿Usas WhatsApp para atender clientes?
                  </p>
                </div>
                <Switch
                  checked={whatsappActive}
                  onCheckedChange={setWhatsappActive}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Palette className="h-5 w-5" />
                Reglas de Marca
              </CardTitle>
              <CardDescription>
                Personaliza cómo se genera tu contenido
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Tono de comunicación</Label>
                <Select value={tone} onValueChange={(v) => setTone(v as typeof tone)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cercano">Cercano y amigable</SelectItem>
                    <SelectItem value="profesional">Profesional y formal</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Llamada a la acción preferida</Label>
                <Select value={ctaPreference} onValueChange={(v) => setCtaPreference(v as typeof ctaPreference)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="whatsapp">Compras Directas (WhatsApp)</SelectItem>
                    <SelectItem value="dm">Envíanos un mensaje directo</SelectItem>
                    <SelectItem value="agenda">Agenda tu cita</SelectItem>
                    <SelectItem value="website">Más Visitas al Sitio Web</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="excludedWords">Palabras a evitar</Label>
                <Input
                  id="excludedWords"
                  value={excludedWords}
                  onChange={(e) => setExcludedWords(e.target.value)}
                  placeholder="Separadas por comas: barato, gratis, urgente"
                />
                <p className="text-xs text-muted-foreground">
                  Estas palabras no aparecerán en el contenido generado por IA
                </p>
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end">
            <Button onClick={handleSave} disabled={saving} size="lg">
              <Save className="mr-2 h-4 w-4" />
              {saving ? "Guardando..." : "Guardar cambios"}
            </Button>
          </div>
        </div>
      </AppLayout>
    </AuthGuard>
  )
}
