"use client"


import { useState } from "react"
import { useRouter } from "next/navigation"
import { useOnboarding } from "@/lib/onboarding-context"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Sparkles, CheckCircle2, Upload, ImageIcon, Award, Target } from "lucide-react"
import { cn } from "@/lib/utils"
import Image from "next/image"

// Force dynamic rendering (requires providers)
export const dynamic = 'force-dynamic';


export default function OnboardingPage() {
  const router = useRouter()
  const {
    data,
    updateBusinessProfile,
    updateBrandRules,
    updateContentSource,
    updateContentLibrary,
    completeOnboarding,
  } = useOnboarding()
  const [step, setStep] = useState(1)
  const [businessName, setBusinessName] = useState(data.businessName)
  const [excludedWordsInput, setExcludedWordsInput] = useState("")

  const totalSteps = 6
  const progress = (step / totalSteps) * 100

  const handleNext = () => {
    if (step < totalSteps) {
      setStep(step + 1)
    }
  }

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1)
    }
  }

  const handleComplete = () => {
    completeOnboarding(businessName)
    router.push("/dashboard")
  }

  const addExcludedWord = () => {
    if (excludedWordsInput.trim() && data.brandRules.excludedWords.length < 3) {
      updateBrandRules({
        excludedWords: [...data.brandRules.excludedWords, excludedWordsInput.trim()],
      })
      setExcludedWordsInput("")
    }
  }

  const removeExcludedWord = (word: string) => {
    updateBrandRules({
      excludedWords: data.brandRules.excludedWords.filter((w) => w !== word),
    })
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-primary/5">
      <div className="mx-auto max-w-3xl px-4 py-8">
        {/* Header */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center">
            <Image src="/logo-redes-pro.png" alt="Redes Pro" width={80} height={80} className="h-20 w-20" />
          </div>
          <h1 className="text-2xl font-bold">Bienvenido a Redes Pro</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Configuración inicial - Paso {step} de {totalSteps}
          </p>
          <Progress value={progress} className="mt-4" />
        </div>

        {/* Step 1: Business Context */}
        {step === 1 && (
          <Card>
            <CardHeader>
              <CardTitle>Cuéntanos sobre tu negocio</CardTitle>
              <p className="text-sm text-muted-foreground">
                Esta información nos permite adaptar el contenido a tu negocio y a tus clientes reales.
              </p>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label>Nombre del negocio</Label>
                <Input
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="Ej: Café Panamá Centro"
                />
              </div>

              <div className="space-y-2">
                <Label>Tipo de negocio</Label>
                <Select
                  value={data.businessProfile.businessType}
                  onValueChange={(value) => updateBusinessProfile({ businessType: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="restaurante">Restaurante</SelectItem>
                    <SelectItem value="cafeteria">Cafetería / Café</SelectItem>
                    <SelectItem value="panaderia">Panadería / Repostería</SelectItem>
                    <SelectItem value="bar">Bar / Antro / Discoteca</SelectItem>
                    <SelectItem value="tienda_ropa">Tienda de Ropa / Moda</SelectItem>
                    <SelectItem value="tienda_regalos">Tienda de Regalos / Souvenirs</SelectItem>
                    <SelectItem value="tienda_mascotas">Tienda de Mascotas / Pet Shop</SelectItem>
                    <SelectItem value="tienda_decoracion">Tienda de Decoración / Hogar</SelectItem>
                    <SelectItem value="supermercado">Supermercado / Tienda de conveniencia</SelectItem>
                    <SelectItem value="libreria">Librería / Papelería</SelectItem>
                    <SelectItem value="floristeria">Floristería</SelectItem>
                    <SelectItem value="joyeria">Joyería / Accesorios</SelectItem>
                    <SelectItem value="farmacia">Farmacia</SelectItem>
                    <SelectItem value="gimnasio">Gimnasio / Fitness / CrossFit</SelectItem>
                    <SelectItem value="estudio_yoga">Estudio de Yoga / Pilates / Bienestar</SelectItem>
                    <SelectItem value="salon_belleza">Salón de Belleza / Estética / Barbería</SelectItem>
                    <SelectItem value="spa">Spa / Centro de Masajes</SelectItem>
                    <SelectItem value="clinica">Clínica / Consultorio Médico</SelectItem>
                    <SelectItem value="dentista">Consultorio Dental</SelectItem>
                    <SelectItem value="veterinaria">Veterinaria / Clínica de Mascotas</SelectItem>
                    <SelectItem value="educacion">Educación / Academia / Instituto</SelectItem>
                    <SelectItem value="guarderia">Guardería / Jardín Infantil</SelectItem>
                    <SelectItem value="taller_mecanico">Taller Mecánico / Automotriz</SelectItem>
                    <SelectItem value="gasolinera">Gasolinera</SelectItem>
                    <SelectItem value="inmobiliaria">Inmobiliaria / Bienes Raíces</SelectItem>
                    <SelectItem value="constructora">Constructora / Arquitectura</SelectItem>
                    <SelectItem value="abogados">Despacho de Abogados / Legal</SelectItem>
                    <SelectItem value="contadores">Contadores / Asesoría Financiera</SelectItem>
                    <SelectItem value="seguros">Seguros</SelectItem>
                    <SelectItem value="viajes">Agencia de Viajes / Turismo</SelectItem>
                    <SelectItem value="hotel">Hotel / Hospedaje / Airbnb</SelectItem>
                    <SelectItem value="estudio_fotografia">Estudio de Fotografía / Video</SelectItem>
                    <SelectItem value="diseno">Estudio de Diseño / Marketing</SelectItem>
                    <SelectItem value="lavanderia">Lavandería / Tintorería</SelectItem>
                    <SelectItem value="servicios">Servicios Profesionales</SelectItem>
                    <SelectItem value="tienda">Tienda / Comercio</SelectItem>
                    <SelectItem value="otro">Otro</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>¿Qué vendes?</Label>
                <Textarea
                  value={data.businessProfile.businessDescription}
                  onChange={(e) => updateBusinessProfile({ businessDescription: e.target.value })}
                  placeholder="Describe tu producto o servicio en 1-2 frases"
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label>Ciudad / zona</Label>
                <Input
                  value={data.businessProfile.city}
                  onChange={(e) => updateBusinessProfile({ city: e.target.value })}
                  placeholder="Ej: Ciudad de Panamá Centro"
                />
              </div>

              <div className="space-y-3">
                <Label>Objetivo principal</Label>
                <RadioGroup
                  value={data.businessProfile.objective}
                  onValueChange={(value: any) => updateBusinessProfile({ objective: value })}
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="mensajes" id="mensajes" />
                    <Label htmlFor="mensajes" className="cursor-pointer font-normal">
                      Más mensajes
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="visitas" id="visitas" />
                    <Label htmlFor="visitas" className="cursor-pointer font-normal">
                      Más visitas
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="ventas" id="ventas" />
                    <Label htmlFor="ventas" className="cursor-pointer font-normal">
                      Más ventas
                    </Label>
                  </div>
                </RadioGroup>
              </div>

              <div className="flex items-center justify-between rounded-lg border p-4">
                <Label htmlFor="whatsapp" className="cursor-pointer">
                  WhatsApp activo
                </Label>
                <Switch
                  id="whatsapp"
                  checked={data.businessProfile.whatsappActive}
                  onCheckedChange={(checked) => updateBusinessProfile({ whatsappActive: checked })}
                />
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 2: Tone and Style */}
        {step === 2 && (
          <Card>
            <CardHeader>
              <CardTitle>Define el tono de tu comunicación</CardTitle>
              <p className="text-sm text-muted-foreground">Estas reglas se respetarán en todos los posts.</p>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-3">
                <Label>Tono de comunicación</Label>
                <RadioGroup
                  value={data.brandRules.tone}
                  onValueChange={(value: any) => updateBrandRules({ tone: value })}
                >
                  <div
                    className={cn(
                      "flex cursor-pointer items-center space-x-3 rounded-lg border-2 p-4 transition-colors",
                      data.brandRules.tone === "cercano" ? "border-primary bg-primary/5" : "border-border",
                    )}
                    onClick={() => updateBrandRules({ tone: "cercano" })}
                  >
                    <RadioGroupItem value="cercano" id="cercano" />
                    <div className="flex-1">
                      <Label htmlFor="cercano" className="cursor-pointer font-semibold">
                        Cercano y amigable
                      </Label>
                      <p className="text-sm text-muted-foreground">Perfecto para negocios locales y comunitarios</p>
                    </div>
                  </div>
                  <div
                    className={cn(
                      "flex cursor-pointer items-center space-x-3 rounded-lg border-2 p-4 transition-colors",
                      data.brandRules.tone === "profesional" ? "border-primary bg-primary/5" : "border-border",
                    )}
                    onClick={() => updateBrandRules({ tone: "profesional" })}
                  >
                    <RadioGroupItem value="profesional" id="profesional" />
                    <div className="flex-1">
                      <Label htmlFor="profesional" className="cursor-pointer font-semibold">
                        Profesional y formal
                      </Label>
                      <p className="text-sm text-muted-foreground">Ideal para servicios B2B y empresas corporativas</p>
                    </div>
                  </div>
                </RadioGroup>
              </div>

              <div className="space-y-3">
                <Label>CTA preferido (Llamado a la acción)</Label>
                <RadioGroup
                  value={data.brandRules.ctaPreference}
                  onValueChange={(value: any) => updateBrandRules({ ctaPreference: value })}
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="whatsapp" id="cta-whatsapp" />
                    <Label htmlFor="cta-whatsapp" className="cursor-pointer font-normal">
                      📱 Compras por WhatsApp
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="dm" id="cta-dm" />
                    <Label htmlFor="cta-dm" className="cursor-pointer font-normal">
                      💬 Envíanos un DM / Mensaje
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="agenda" id="cta-agenda" />
                    <Label htmlFor="cta-agenda" className="cursor-pointer font-normal">
                      📅 Agenda tu cita / reserva
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="website" id="cta-website" />
                    <Label htmlFor="cta-website" className="cursor-pointer font-normal">
                      🌐 Visitas al sitio web
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="ubicacion" id="cta-ubicacion" />
                    <Label htmlFor="cta-ubicacion" className="cursor-pointer font-normal">
                      📍 Visitas al local / ubicación
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="telefono" id="cta-telefono" />
                    <Label htmlFor="cta-telefono" className="cursor-pointer font-normal">
                      📞 Llamadas telefónicas
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="delivery" id="cta-delivery" />
                    <Label htmlFor="cta-delivery" className="cursor-pointer font-normal">
                      🚚 Pedidos a domicilio / Delivery
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="promocion" id="cta-promocion" />
                    <Label htmlFor="cta-promocion" className="cursor-pointer font-normal">
                      🏷️ Ver promociones / ofertas
                    </Label>
                  </div>
                </RadioGroup>
              </div>

              <div className="space-y-2">
                <Label>Palabras que NO quieres usar (opcional, máx. 3)</Label>
                <div className="flex gap-2">
                  <Input
                    value={excludedWordsInput}
                    onChange={(e) => setExcludedWordsInput(e.target.value)}
                    placeholder="Escribe una palabra"
                    disabled={data.brandRules.excludedWords.length >= 3}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault()
                        addExcludedWord()
                      }
                    }}
                  />
                  <Button
                    type="button"
                    onClick={addExcludedWord}
                    disabled={data.brandRules.excludedWords.length >= 3 || !excludedWordsInput.trim()}
                  >
                    Agregar
                  </Button>
                </div>
                {data.brandRules.excludedWords.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {data.brandRules.excludedWords.map((word) => (
                      <Badge key={word} variant="secondary" className="gap-1">
                        {word}
                        <button
                          onClick={() => removeExcludedWord(word)}
                          className="ml-1 rounded-full hover:bg-background"
                        >
                          ×
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 3: Content Source */}
        {step === 3 && (
          <Card>
            <CardHeader>
              <CardTitle>Usar material existente</CardTitle>
              <p className="text-sm text-muted-foreground">
                La plataforma funciona desde el día 1 incluso si no subes imágenes. Usar fotos reales mejora el
                rendimiento.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div
                className={cn(
                  "cursor-pointer rounded-lg border-2 p-6 transition-colors",
                  data.contentSource.type === "existing" ? "border-primary bg-primary/5" : "border-border",
                )}
                onClick={() => updateContentSource({ type: "existing" })}
              >
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                    <Sparkles className="h-6 w-6 text-primary" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold">Usar fotos y publicaciones existentes de mis redes</h3>
                    <p className="mt-1 text-sm text-muted-foreground">Recomendado - Comenzar automáticamente</p>
                  </div>
                  {data.contentSource.type === "existing" && <CheckCircle2 className="h-5 w-5 text-primary" />}
                </div>
              </div>

              <div
                className={cn(
                  "cursor-pointer rounded-lg border-2 p-6 transition-colors",
                  data.contentSource.type === "upload" ? "border-primary bg-primary/5" : "border-border",
                )}
                onClick={() => updateContentSource({ type: "upload" })}
              >
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                    <Upload className="h-6 w-6 text-primary" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold">Subir mis propias imágenes ahora</h3>
                    <p className="mt-1 text-sm text-muted-foreground">Personaliza desde el inicio</p>
                  </div>
                  {data.contentSource.type === "upload" && <CheckCircle2 className="h-5 w-5 text-primary" />}
                </div>
              </div>

              {data.contentSource.type === "upload" && (
                <div className="mt-4 rounded-lg border-2 border-dashed p-8 text-center">
                  <Upload className="mx-auto h-12 w-12 text-muted-foreground" />
                  <p className="mt-2 text-sm text-muted-foreground">
                    Arrastra imágenes aquí o haz clic para seleccionar
                  </p>
                  <Button variant="outline" size="sm" className="mt-4 bg-transparent">
                    Seleccionar archivos
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Step 4: Content Library */}
        {step === 4 && (
          <Card>
            <CardHeader>
              <CardTitle>Mejora tus resultados (opcional)</CardTitle>
              <p className="text-sm text-muted-foreground">
                Puedes completar esto más tarde. No detiene las publicaciones.
              </p>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-3">
                <div
                  className="flex cursor-pointer items-center justify-between rounded-lg border p-4 transition-colors hover:bg-accent/50"
                  onClick={() => updateContentLibrary({ hasPhotos: !data.contentLibrary.hasPhotos })}
                >
                  <div className="flex items-center gap-3">
                    <ImageIcon className="h-5 w-5 text-muted-foreground" />
                    <span>5-10 fotos del negocio</span>
                  </div>
                  {data.contentLibrary.hasPhotos && <CheckCircle2 className="h-5 w-5 text-primary" />}
                </div>

                <div
                  className="flex cursor-pointer items-center justify-between rounded-lg border p-4 transition-colors hover:bg-accent/50"
                  onClick={() => updateContentLibrary({ hasPromotion: !data.contentLibrary.hasPromotion })}
                >
                  <div className="flex items-center gap-3">
                    <Target className="h-5 w-5 text-muted-foreground" />
                    <span>1 promoción actual</span>
                  </div>
                  {data.contentLibrary.hasPromotion && <CheckCircle2 className="h-5 w-5 text-primary" />}
                </div>

                <div
                  className="flex cursor-pointer items-center justify-between rounded-lg border p-4 transition-colors hover:bg-accent/50"
                  onClick={() => updateContentLibrary({ hasLogo: !data.contentLibrary.hasLogo })}
                >
                  <div className="flex items-center gap-3">
                    <Award className="h-5 w-5 text-muted-foreground" />
                    <span>Logo (opcional)</span>
                  </div>
                  {data.contentLibrary.hasLogo && <CheckCircle2 className="h-5 w-5 text-primary" />}
                </div>
              </div>

              <div className="rounded-lg bg-muted/50 p-4">
                <p className="text-sm text-muted-foreground">
                  Los elementos seleccionados mejorarán la calidad visual de tus publicaciones automáticas.
                </p>
              </div>

              <div className="flex gap-3">
                <Button variant="outline" className="flex-1 bg-transparent">
                  Subir ahora (recomendado)
                </Button>
                <Button variant="ghost" className="flex-1">
                  Saltar por ahora
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 5: Summary */}
        {step === 5 && (
          <Card>
            <CardHeader>
              <CardTitle>Así vamos a trabajar contigo</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="rounded-lg border p-4">
                  <h3 className="mb-2 font-semibold">Tu negocio</h3>
                  <p className="text-sm leading-relaxed">
                    {businessName} - {data.businessProfile.businessDescription}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">{data.businessProfile.city}</p>
                </div>

                <div className="rounded-lg border p-4">
                  <h3 className="mb-2 font-semibold">Objetivo principal</h3>
                  <p className="text-sm leading-relaxed">
                    Generar{" "}
                    {data.businessProfile.objective === "mensajes"
                      ? "más mensajes"
                      : data.businessProfile.objective === "visitas"
                        ? "más visitas"
                        : "más ventas"}
                    {data.businessProfile.whatsappActive && data.businessProfile.objective === "mensajes"
                      ? " a WhatsApp"
                      : ""}
                  </p>
                </div>

                <div className="rounded-lg border p-4">
                  <h3 className="mb-2 font-semibold">Estilo de contenido</h3>
                  <p className="text-sm leading-relaxed">
                    Tono {data.brandRules.tone === "cercano" ? "cercano y amigable" : "profesional y formal"} con
                    llamados a{" "}
                    {data.brandRules.ctaPreference === "whatsapp"
                      ? "WhatsApp"
                      : data.brandRules.ctaPreference === "dm"
                        ? "mensaje directo"
                        : "agendar cita"}
                  </p>
                </div>

                <div className="rounded-lg border p-4">
                  <h3 className="mb-2 font-semibold">Fuente de contenido</h3>
                  <p className="text-sm leading-relaxed">
                    {data.contentSource.type === "existing"
                      ? "Usaremos principalmente material existente de tus redes"
                      : "Usaremos las imágenes que subiste"}
                  </p>
                </div>

                <div className="rounded-lg border p-4">
                  <h3 className="mb-2 font-semibold">Frecuencia sugerida</h3>
                  <p className="text-sm leading-relaxed">5 posts por semana (ajustable)</p>
                </div>
              </div>

              <div className="rounded-lg bg-primary/5 p-4">
                <p className="text-sm leading-relaxed">
                  Durante los primeros 7-14 días el sistema aprende qué funciona mejor con tu audiencia y optimiza
                  automáticamente.
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 6: Activate */}
        {step === 6 && (
          <Card>
            <CardHeader>
              <CardTitle>Todo listo</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex flex-col items-center py-8 text-center">
                <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-primary">
                  <CheckCircle2 className="h-10 w-10 text-primary-foreground" />
                </div>
                <h2 className="mb-2 text-2xl font-bold">{businessName}</h2>
                <p className="text-muted-foreground">Tu cuenta está configurada y lista para comenzar</p>
              </div>

              <div className="space-y-3 rounded-lg border p-4">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-primary" />
                  <span className="text-sm">Perfil de negocio completo</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-primary" />
                  <span className="text-sm">Preferencias de contenido configuradas</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-primary" />
                  <span className="text-sm">Plan automático listo para activarse</span>
                </div>
              </div>

              <div className="rounded-lg bg-muted/50 p-4">
                <p className="text-sm leading-relaxed">
                  Podrás pausar, editar o cambiar cualquier post cuando quieras. Tienes control total.
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Navigation */}
        <div className="mt-6 flex justify-between">
          <Button variant="outline" onClick={handleBack} disabled={step === 1} className="bg-transparent">
            Atrás
          </Button>
          {step < totalSteps ? (
            <Button onClick={handleNext}>Continuar</Button>
          ) : (
            <Button onClick={handleComplete} size="lg">
              Activar mi plan automático
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
