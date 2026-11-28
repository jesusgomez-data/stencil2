'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import { useCart } from '@/context/CartContext'
import { Order } from '@/types'
import { getStripe } from '@/lib/stripe'
import StripePaymentForm from '@/components/checkout/StripePaymentForm'
import { Elements } from '@stripe/react-stripe-js'
import { ArrowLeft, Check, CreditCard, Shield, Truck, Sparkles, ShoppingBag, AlertTriangle, Lock, Package, QrCode, Mail, MapPin } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

export default function CheckoutPage() {
  const { cartItems, total, subtotal, discount, tax, shippingCost, promoCode, completeCheckout } = useCart()
  const [step, setStep] = useState<'details' | 'payment' | 'success'>('details')
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null)
  
  // Shipping Form State
  const [formEmail, setFormEmail] = useState('')
  const [formName, setFormName] = useState('')
  const [formLastName, setFormLastName] = useState('')
  const [formAddress, setFormAddress] = useState('')
  const [formCity, setFormCity] = useState('')
  const [formPostalCode, setFormPostalCode] = useState('')
  const [formPhone, setFormPhone] = useState('')
  const [formAcceptTerms, setFormAcceptTerms] = useState(false)
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})

  // Stripe Integration States
  const [clientSecret, setClientSecret] = useState<string | null>(null)
  const [currentOrderId, setCurrentOrderId] = useState<string>('')
  const [isDemoMode, setIsDemoMode] = useState(false)
  const [demoNotice, setDemoNotice] = useState<string | null>(null)
  const [isLoadingIntent, setIsLoadingIntent] = useState(false)
  const [intentError, setIntentError] = useState<string | null>(null)

  // Demo Payment Form State (Fallback when keys aren't set)
  const [cardNumber, setCardNumber] = useState('')
  const [cardHolder, setCardHolder] = useState('')
  const [cardExpiry, setCardExpiry] = useState('')
  const [cardCvc, setCardCvc] = useState('')
  const [isProcessingDemo, setIsProcessingDemo] = useState(false)
  const [paymentErrors, setPaymentErrors] = useState<Record<string, string>>({})

  const validateDetails = () => {
    const errors: Record<string, string> = {}
    if (!formEmail.includes('@')) errors.email = 'Email inválido'
    if (!formName.trim()) errors.name = 'El nombre es obligatorio'
    if (!formLastName.trim()) errors.lastName = 'El apellido es obligatorio'
    if (!formAddress.trim()) errors.address = 'La dirección es obligatoria'
    if (!formCity.trim()) errors.city = 'La ciudad es obligatoria'
    if (!/^\d{5}$/.test(formPostalCode)) errors.postalCode = 'Código postal debe ser de 5 dígitos'
    if (!/^\+?\d{9,12}$/.test(formPhone.replace(/\s/g, ''))) errors.phone = 'Teléfono inválido'
    if (!formAcceptTerms) errors.terms = 'Debes aceptar los Términos y la Política de Privacidad'

    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  const validateDemoPayment = () => {
    const errors: Record<string, string> = {}
    const cleanCard = cardNumber.replace(/\s/g, '')
    if (cleanCard.length < 16) errors.cardNumber = 'Número de tarjeta incompleto'
    if (!cardHolder.trim()) errors.cardHolder = 'Nombre del titular requerido'
    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(cardExpiry)) errors.cardExpiry = 'Formato MM/AA inválido'
    if (!/^\d{3}$/.test(cardCvc)) errors.cardCvc = 'CVC debe tener 3 dígitos'

    setPaymentErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleNextStep = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validateDetails()) return

    setIsLoadingIntent(true)
    setIntentError(null)

    try {
      const res = await fetch('/api/checkout/create-payment-intent', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          items: cartItems.map((item) => ({
            id: item.id,
            slug: item.slug,
            price: item.price,
            quantity: item.quantity,
            color: item.color,
          })),
          shippingAddress: {
            name: `${formName} ${formLastName}`.trim(),
            address: formAddress,
            city: formCity,
            postalCode: formPostalCode,
            email: formEmail,
            phone: formPhone,
          },
          promoCode,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Error al conectar con la pasarela de pago')
      }

      setCurrentOrderId(data.orderId)
      setClientSecret(data.clientSecret)
      setIsDemoMode(Boolean(data.demoMode))
      if (data.message) {
        setDemoNotice(data.message)
      }

      setStep('payment')
    } catch (err: any) {
      console.error('Error al inicializar pago:', err)
      setIntentError(err.message || 'No se pudo inicializar la pasarela de pagos. Por favor, reintenta.')
    } finally {
      setIsLoadingIntent(false)
    }
  }

  // Handle successful Stripe payment
  const handleStripeSuccess = (paymentIntentId: string) => {
    const order = completeCheckout(
      {
        name: `${formName} ${formLastName}`.trim(),
        address: formAddress,
        city: formCity,
        postalCode: formPostalCode,
        email: formEmail,
        phone: formPhone,
      },
      {
        orderId: currentOrderId,
        stripeId: paymentIntentId,
      }
    )
    setCreatedOrder(order)
    setStep('success')
  }

  // Handle simulated demo payment
  const handleDemoPaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (validateDemoPayment()) {
      setIsProcessingDemo(true)
      setTimeout(() => {
        setIsProcessingDemo(false)
        const order = completeCheckout(
          {
            name: `${formName} ${formLastName}`.trim(),
            address: formAddress,
            city: formCity,
            postalCode: formPostalCode,
            email: formEmail,
            phone: formPhone,
          },
          {
            orderId: currentOrderId || `S2-ORD-${Math.floor(100000 + Math.random() * 900000)}`,
            stripeId: `s2_demo_${Date.now()}`,
          }
        )
        setCreatedOrder(order)
        setStep('success')
      }, 1500)
    }
  }

  // Format Card Number (adds spaces every 4 digits)
  const handleCardNumberChange = (value: string) => {
    const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '')
    const matches = v.match(/\d{4,16}/g)
    const match = (matches && matches[0]) || ''
    const parts = []

    for (let i = 0, len = match.length; i < len; i += 4) {
      parts.push(match.substring(i, i + 4))
    }

    if (parts.length > 0) {
      setCardNumber(parts.join(' '))
    } else {
      setCardNumber(v)
    }
  }

  // Format Expiry Date (adds slash)
  const handleExpiryChange = (value: string) => {
    const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '')
    if (v.length >= 2) {
      setCardExpiry(`${v.substring(0, 2)}/${v.substring(2, 4)}`)
    } else {
      setCardExpiry(v)
    }
  }

  if (cartItems.length === 0 && step !== 'success') {
    return (
      <div className="bg-black min-h-screen flex flex-col justify-between">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center py-32 px-6 text-center">
          <ShoppingBag size={24} className="text-white/30 mb-4" />
          <h1 className="font-bebas text-4xl text-white tracking-wide uppercase mb-4">CARRITO VACÍO</h1>
          <p className="font-code text-xs text-white/40 mb-8 max-w-sm">No puedes realizar el checkout sin artículos en tu carrito.</p>
          <Link href="/tienda" className="font-code text-[10px] tracking-widest text-black bg-white hover:bg-white/80 px-8 py-3.5 transition-colors uppercase font-bold rounded-sm">
            IR A LA TIENDA
          </Link>
        </div>
        <Footer />
      </div>
    )
  }

  // Stripe appearance theme
  const stripeOptions = clientSecret
    ? {
        clientSecret,
        appearance: {
          theme: 'night' as const,
          variables: {
            colorPrimary: '#FFFFFF',
            colorBackground: '#0a0a0a',
            colorText: '#FFFFFF',
            colorDanger: '#CC0000',
            fontFamily: 'monospace, Courier New, sans-serif',
            borderRadius: '2px',
            spacingUnit: '4px',
          },
          rules: {
            '.Input': {
              backgroundColor: '#000000',
              border: '1px solid rgba(255, 255, 255, 0.15)',
              fontSize: '12px',
            },
            '.Input:focus': {
              border: '1px solid rgba(255, 255, 255, 0.5)',
              boxShadow: 'none',
            },
            '.Tab': {
              backgroundColor: '#050505',
              border: '1px solid rgba(255, 255, 255, 0.1)',
            },
            '.Tab--selected': {
              backgroundColor: '#141414',
              borderColor: '#FFFFFF',
            },
            '.Label': {
              color: 'rgba(255, 255, 255, 0.6)',
              fontSize: '10px',
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
            },
          },
        },
      }
    : null

  return (
    <div className="bg-black min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1 pt-28 pb-20 px-6 lg:px-10 max-w-[1400px] mx-auto w-full">
        {step !== 'success' ? (
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_420px] gap-10 items-start">
            
            {/* LEFT SIDE: Steps Forms */}
            <div className="border border-white/[0.06] bg-[#0c0c0c] rounded-xl p-6 md:p-8 text-left">
              {/* Stepper Header */}
              <div className="flex items-center gap-4 mb-8 pb-4 border-b border-white/[0.05]">
                <button
                  onClick={() => step === 'payment' && setStep('details')}
                  disabled={step === 'details'}
                  className={`text-white/30 hover:text-white transition-colors p-1 flex items-center justify-center ${step === 'details' ? 'opacity-0 pointer-events-none' : ''}`}
                >
                  <ArrowLeft size={16} />
                </button>
                <div>
                  <span className="font-code text-[8px] tracking-[0.3em] text-[#C4822A] uppercase block">
                    PASO {step === 'details' ? '1 DE 2' : '2 DE 2'}
                  </span>
                  <h1 className="font-bebas text-3xl text-white tracking-wide uppercase leading-none mt-1">
                    {step === 'details' ? 'DATOS DE ENVÍO' : 'INFORMACIÓN DE PAGO'}
                  </h1>
                </div>
              </div>

              {intentError && (
                <div className="mb-6 p-4 bg-[#CC0000]/10 border border-[#CC0000]/30 rounded-sm text-[#ff6b6b] flex items-center gap-3">
                  <AlertTriangle size={16} className="flex-shrink-0" />
                  <p className="font-code text-[10px] uppercase tracking-wider">{intentError}</p>
                </div>
              )}

              {/* STEP 1: Details form */}
              {step === 'details' && (
                <form onSubmit={handleNextStep} className="space-y-6">
                  {/* INPOST SHIPPING NOTICE */}
                  <div className="p-4 md:p-5 rounded-lg border border-[#C4822A]/35 bg-gradient-to-br from-[#17130e] to-[#0a0a0a] text-left relative overflow-hidden">
                    <div className="flex items-start gap-3.5">
                      <div className="w-9 h-9 rounded-md bg-[#C4822A]/15 border border-[#C4822A]/30 flex items-center justify-center flex-shrink-0 text-[#C4822A] mt-0.5">
                        <Package size={18} />
                      </div>
                      <div className="space-y-2 flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-code text-[10px] tracking-[0.2em] text-[#C4822A] font-bold uppercase">
                            ENTREGA EN LOCKER O PUNTO PACK (INPOST)
                          </span>
                          <span className="bg-[#C4822A]/20 text-[#e6a247] text-[8px] font-code px-2 py-0.5 rounded tracking-wider uppercase font-semibold">
                            3 A 4 DÍAS
                          </span>
                        </div>

                        <p className="font-code text-[11px] text-white/90 leading-relaxed">
                          Los envíos se hacen a través de los <strong className="text-white">Locker o Punto Pack de InPost</strong>, no te preocupes, siempre elegimos el locker más cercano de tu hogar.
                        </p>

                        <div className="pt-2 border-t border-white/[0.07] grid grid-cols-1 sm:grid-cols-2 gap-2.5 font-code text-[9px] text-white/70">
                          <div className="flex items-start gap-2">
                            <QrCode size={13} className="text-[#C4822A] flex-shrink-0 mt-0.5" />
                            <span>De <strong>3 ó 4 días</strong>, recibirás un <strong>código QR</strong> a tu correo o mensaje de texto para avisarte que tu pedido ya lo puedes retirar.</span>
                          </div>
                          <div className="flex items-start gap-2">
                            <Mail size={13} className="text-[#C4822A] flex-shrink-0 mt-0.5" />
                            <span>Cualquier inconveniente puedes escribirnos a <a href="mailto:soporte@stencil2.com" className="text-white underline hover:text-[#C4822A] transition-colors">soporte@stencil2.com</a></span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="font-code text-[9px] tracking-widest text-white/40 uppercase block mb-2">NOMBRE</label>
                      <input
                        type="text"
                        value={formName}
                        onChange={(e) => setFormName(e.target.value)}
                        className={`w-full bg-black border ${formErrors.name ? 'border-[#CC0000]' : 'border-white/15'} text-white font-code text-[10px] tracking-widest px-4 py-3 focus:outline-none focus:border-white/30 transition-colors uppercase rounded-sm`}
                      />
                      {formErrors.name && <p className="font-code text-[8px] text-[#CC0000] uppercase mt-1.5">{formErrors.name}</p>}
                    </div>

                    <div>
                      <label className="font-code text-[9px] tracking-widest text-white/40 uppercase block mb-2">APELLIDOS</label>
                      <input
                        type="text"
                        value={formLastName}
                        onChange={(e) => setFormLastName(e.target.value)}
                        className={`w-full bg-black border ${formErrors.lastName ? 'border-[#CC0000]' : 'border-white/15'} text-white font-code text-[10px] tracking-widest px-4 py-3 focus:outline-none focus:border-white/30 transition-colors uppercase rounded-sm`}
                      />
                      {formErrors.lastName && <p className="font-code text-[8px] text-[#CC0000] uppercase mt-1.5">{formErrors.lastName}</p>}
                    </div>
                  </div>

                  <div>
                    <label className="font-code text-[9px] tracking-widest text-white/40 uppercase block mb-2">CORREO ELECTRÓNICO</label>
                    <input
                      type="email"
                      value={formEmail}
                      onChange={(e) => setFormEmail(e.target.value)}
                      className={`w-full bg-black border ${formErrors.email ? 'border-[#CC0000]' : 'border-white/15'} text-white font-code text-[10px] tracking-widest px-4 py-3 focus:outline-none focus:border-white/30 transition-colors rounded-sm`}
                    />
                    {formErrors.email && <p className="font-code text-[8px] text-[#CC0000] uppercase mt-1.5">{formErrors.email}</p>}
                  </div>

                  <div>
                    <label className="font-code text-[9px] tracking-widest text-white/40 uppercase block mb-2">DIRECCIÓN DE ENTREGA</label>
                    <input
                      type="text"
                      placeholder="CALLE, PORTAL, PISO..."
                      value={formAddress}
                      onChange={(e) => setFormAddress(e.target.value)}
                      className={`w-full bg-black border ${formErrors.address ? 'border-[#CC0000]' : 'border-white/15'} text-white font-code text-[10px] tracking-widest px-4 py-3 focus:outline-none focus:border-white/30 transition-colors uppercase rounded-sm`}
                    />
                    <p className="font-code text-[8px] text-white/35 uppercase mt-1">Usaremos tu dirección para ubicar el Locker o Punto Pack InPost más cercano a ti</p>
                    {formErrors.address && <p className="font-code text-[8px] text-[#CC0000] uppercase mt-1.5">{formErrors.address}</p>}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="font-code text-[9px] tracking-widest text-white/40 uppercase block mb-2">CIUDAD</label>
                      <input
                        type="text"
                        value={formCity}
                        onChange={(e) => setFormCity(e.target.value)}
                        className={`w-full bg-black border ${formErrors.city ? 'border-[#CC0000]' : 'border-white/15'} text-white font-code text-[10px] tracking-widest px-4 py-3 focus:outline-none focus:border-white/30 transition-colors uppercase rounded-sm`}
                      />
                      {formErrors.city && <p className="font-code text-[8px] text-[#CC0000] uppercase mt-1.5">{formErrors.city}</p>}
                    </div>

                    <div>
                      <label className="font-code text-[9px] tracking-widest text-white/40 uppercase block mb-2">CÓDIGO POSTAL</label>
                      <input
                        type="text"
                        placeholder="28001"
                        maxLength={5}
                        value={formPostalCode}
                        onChange={(e) => setFormPostalCode(e.target.value)}
                        className={`w-full bg-black border ${formErrors.postalCode ? 'border-[#CC0000]' : 'border-white/15'} text-white font-code text-[10px] tracking-widest px-4 py-3 focus:outline-none focus:border-white/30 transition-colors uppercase rounded-sm`}
                      />
                      {formErrors.postalCode && <p className="font-code text-[8px] text-[#CC0000] uppercase mt-1.5">{formErrors.postalCode}</p>}
                    </div>
                  </div>

                  <div>
                    <label className="font-code text-[9px] tracking-widest text-white/40 uppercase block mb-2">TELÉFONO DE CONTACTO</label>
                    <input
                      type="text"
                      placeholder="600000000"
                      value={formPhone}
                      onChange={(e) => setFormPhone(e.target.value)}
                      className={`w-full bg-black border ${formErrors.phone ? 'border-[#CC0000]' : 'border-white/15'} text-white font-code text-[10px] tracking-widest px-4 py-3 focus:outline-none focus:border-white/30 transition-colors rounded-sm`}
                    />
                    <p className="font-code text-[8px] text-white/35 uppercase mt-1">Recibirás aquí el SMS con el código QR para retirar tu paquete</p>
                    {formErrors.phone && <p className="font-code text-[8px] text-[#CC0000] uppercase mt-1.5">{formErrors.phone}</p>}
                  </div>

                  <div className="pt-2">
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formAcceptTerms}
                        onChange={(e) => setFormAcceptTerms(e.target.checked)}
                        className="mt-0.5 w-3.5 h-3.5 rounded border border-white/20 bg-black accent-[#C4822A] cursor-pointer"
                        required
                      />
                      <span className="font-code text-[9px] text-white/50 leading-tight uppercase select-none">
                        He leído y acepto los{' '}
                        <Link href="/terminos" target="_blank" className="text-white underline hover:text-[#C4822A]">
                          Términos y Condiciones
                        </Link>{' '}
                        y la{' '}
                        <Link href="/privacidad" target="_blank" className="text-white underline hover:text-[#C4822A]">
                          Política de Privacidad
                        </Link>
                      </span>
                    </label>
                    {formErrors.terms && (
                      <p className="font-code text-[8px] text-[#CC0000] uppercase mt-1.5">{formErrors.terms}</p>
                    )}
                  </div>

                  <div className="pt-4 border-t border-white/[0.05]">
                    <button
                      type="submit"
                      disabled={isLoadingIntent}
                      className="w-full bg-white text-black hover:bg-white/80 font-code text-[10px] tracking-[0.25em] py-4 rounded-sm font-bold uppercase transition-colors flex items-center justify-center gap-2"
                    >
                      {isLoadingIntent ? (
                        <span className="flex items-center gap-2">
                          <span className="w-3.5 h-3.5 border-2 border-black/20 border-t-black rounded-full animate-spin" />
                          PREPARANDO PASARELA...
                        </span>
                      ) : (
                        'CONTINUAR AL PAGO'
                      )}
                    </button>
                  </div>
                </form>
              )}

              {/* STEP 2: Payment options */}
              {step === 'payment' && (
                <div>
                  {/* REAL STRIPE ELEMENTS INTEGRATION */}
                  {!isDemoMode && clientSecret && stripeOptions && getStripe() ? (
                    <Elements stripe={getStripe()} options={stripeOptions}>
                      <StripePaymentForm
                        total={total}
                        orderId={currentOrderId}
                        customerEmail={formEmail}
                        onPaymentSuccess={handleStripeSuccess}
                      />
                    </Elements>
                  ) : (
                    /* DEMO FALLBACK WHEN KEYS ARE NOT CONFIGURED IN .env.local */
                    <div className="space-y-6">
                      <div className="p-4 bg-[#C4822A]/10 border border-[#C4822A]/30 rounded-sm text-[#e6a247] flex items-start gap-3">
                        <AlertTriangle size={16} className="flex-shrink-0 mt-0.5" />
                        <div className="space-y-1">
                          <p className="font-code text-[10px] font-bold tracking-wider uppercase">
                            MODO DEMOSTRACIÓN ACTIVO
                          </p>
                          <p className="font-code text-[9px] text-white/70 leading-relaxed uppercase">
                            {demoNotice || 'Para procesar transacciones reales con Stripe, añade tus claves en .env.local. A continuación puedes completar el flujo en modo simulación de prueba.'}
                          </p>
                        </div>
                      </div>

                      {/* Virtual Credit Card Premium Illustration */}
                      <div className="relative w-full aspect-[1.58/1] rounded-xl overflow-hidden bg-gradient-to-br from-white/10 to-white/[0.02] border border-white/20 p-6 flex flex-col justify-between shadow-2xl backdrop-blur-md">
                        <div className="flex justify-between items-start">
                          <div className="w-10 h-7 rounded bg-amber-400/80 opacity-80 shadow-[0_0_8px_rgba(251,191,36,0.3)]" />
                          <span className="font-code text-[11px] tracking-widest text-white font-bold opacity-80">STENCIL2</span>
                        </div>

                        <p className="font-code text-base md:text-lg tracking-[0.15em] text-white/90 text-center my-4 font-medium">
                          {cardNumber || '•••• •••• •••• ••••'}
                        </p>

                        <div className="flex justify-between items-end">
                          <div>
                            <span className="font-code text-[7px] text-white/30 block tracking-wider">TITULAR</span>
                            <span className="font-code text-[9px] text-white/80 block uppercase tracking-widest truncate max-w-[180px]">
                              {cardHolder || 'NOMBRE APELLIDO'}
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="font-code text-[7px] text-white/30 block tracking-wider">CADUCIDAD</span>
                            <span className="font-code text-[9px] text-white/80 block tracking-wider">
                              {cardExpiry || 'MM/AA'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <form onSubmit={handleDemoPaymentSubmit} className="space-y-4">
                        <div>
                          <label className="font-code text-[9px] tracking-widest text-white/40 uppercase block mb-2">TITULAR DE LA TARJETA</label>
                          <input
                            type="text"
                            placeholder="COMO APARECE EN LA TARJETA"
                            value={cardHolder}
                            onChange={(e) => setCardHolder(e.target.value)}
                            className={`w-full bg-black border ${paymentErrors.cardHolder ? 'border-[#CC0000]' : 'border-white/15'} text-white font-code text-[10px] tracking-widest px-4 py-3 focus:outline-none focus:border-white/30 transition-colors uppercase rounded-sm`}
                          />
                          {paymentErrors.cardHolder && <p className="font-code text-[8px] text-[#CC0000] uppercase mt-1.5">{paymentErrors.cardHolder}</p>}
                        </div>

                        <div>
                          <label className="font-code text-[9px] tracking-widest text-white/40 uppercase block mb-2">NÚMERO DE TARJETA</label>
                          <div className="relative">
                            <input
                              type="text"
                              placeholder="0000 0000 0000 0000"
                              maxLength={19}
                              value={cardNumber}
                              onChange={(e) => handleCardNumberChange(e.target.value)}
                              className={`w-full bg-black border ${paymentErrors.cardNumber ? 'border-[#CC0000]' : 'border-white/15'} text-white font-code text-[10px] tracking-widest pl-11 pr-4 py-3 focus:outline-none focus:border-white/30 transition-colors rounded-sm`}
                            />
                            <CreditCard size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30" />
                          </div>
                          {paymentErrors.cardNumber && <p className="font-code text-[8px] text-[#CC0000] uppercase mt-1.5">{paymentErrors.cardNumber}</p>}
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="font-code text-[9px] tracking-widest text-white/40 uppercase block mb-2">VENCIMIENTO</label>
                            <input
                              type="text"
                              placeholder="MM/AA"
                              maxLength={5}
                              value={cardExpiry}
                              onChange={(e) => handleExpiryChange(e.target.value)}
                              className={`w-full bg-black border ${paymentErrors.cardExpiry ? 'border-[#CC0000]' : 'border-white/15'} text-white font-code text-[10px] tracking-widest px-4 py-3 focus:outline-none focus:border-white/30 transition-colors rounded-sm`}
                            />
                            {paymentErrors.cardExpiry && <p className="font-code text-[8px] text-[#CC0000] uppercase mt-1.5">{paymentErrors.cardExpiry}</p>}
                          </div>

                          <div>
                            <label className="font-code text-[9px] tracking-widest text-white/40 uppercase block mb-2">CÓDIGO CVC</label>
                            <input
                              type="password"
                              placeholder="•••"
                              maxLength={3}
                              value={cardCvc}
                              onChange={(e) => setCardCvc(e.target.value.replace(/[^0-9]/g, ''))}
                              className={`w-full bg-black border ${paymentErrors.cardCvc ? 'border-[#CC0000]' : 'border-white/15'} text-white font-code text-[10px] tracking-widest px-4 py-3 focus:outline-none focus:border-white/30 transition-colors rounded-sm`}
                            />
                            {paymentErrors.cardCvc && <p className="font-code text-[8px] text-[#CC0000] uppercase mt-1.5">{paymentErrors.cardCvc}</p>}
                          </div>
                        </div>

                        <div className="pt-4 border-t border-white/[0.05]">
                          <button
                            type="submit"
                            disabled={isProcessingDemo}
                            className="w-full bg-[#CC0000] hover:bg-[#B00000] disabled:bg-red-900 text-white font-code text-[10px] tracking-[0.25em] py-4 rounded-sm font-bold uppercase transition-colors flex items-center justify-center gap-2"
                          >
                            {isProcessingDemo ? (
                              <span className="flex items-center gap-2">
                                <span className="w-3.5 h-3.5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                                PROCESANDO SIMULACIÓN...
                              </span>
                            ) : (
                              `COMPLETAR PAGO (MODO PRUEBA) — ${total.toFixed(2)} EUR`
                            )}
                          </button>
                        </div>
                      </form>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* RIGHT SIDE: Summary breakdown */}
            <div className="border border-white/[0.06] bg-[#0c0c0c] p-6 rounded-xl text-left space-y-5">
              <p className="font-code text-[10px] tracking-[0.25em] text-white/30 uppercase border-b border-white/[0.06] pb-3 font-semibold">
                RESUMEN DE COMPRA
              </p>

              {/* Items List */}
              <div className="space-y-4 max-h-[220px] overflow-y-auto pr-1">
                {cartItems.map((item) => (
                  <div key={`${item.id}-${item.color}`} className="flex justify-between items-center text-left gap-4">
                    <div>
                      <p className="font-bebas text-sm tracking-wide text-white uppercase">
                        {item.name} <span className="font-code text-[9px] text-white/30 lowercase">x{item.quantity}</span>
                      </p>
                      <span className="font-code text-[8px] text-[#C4822A] uppercase block">
                        COLOR: {item.colorLabel}
                      </span>
                    </div>
                    <span className="font-bebas text-sm tracking-wide text-white/90 whitespace-nowrap">
                      {(item.price * item.quantity).toFixed(2)} EUR
                    </span>
                  </div>
                ))}
              </div>

              {/* Summary Prices */}
              <div className="border-t border-white/[0.06] pt-4 space-y-2.5 font-code text-[10px] uppercase text-white/40">
                <div className="flex justify-between">
                  <span>SUBTOTAL</span>
                  <span className="text-white">{subtotal.toFixed(2)} EUR</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-[#CC0000]">
                    <span>DESCUENTO ({promoCode})</span>
                    <span>-{discount.toFixed(2)} EUR</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>IVA INCLUIDO (21%)</span>
                  <span className="text-white/80 font-medium">{tax.toFixed(2)} EUR</span>
                </div>
                <div className="flex justify-between">
                  <span>ENVÍO</span>
                  <span className="text-white">
                    {shippingCost === 0 ? 'GRATIS' : `${shippingCost.toFixed(2)} EUR`}
                  </span>
                </div>
              </div>

              {/* Grand Total */}
              <div className="border-t border-white/[0.06] pt-4 flex justify-between items-baseline">
                <span className="font-code text-xs text-white uppercase font-bold">TOTAL COMPRA</span>
                <div className="text-right">
                  <span className="font-bebas text-2xl tracking-wide text-white block">
                    {total.toFixed(2)} EUR
                  </span>
                  <span className="font-code text-[7px] tracking-wider text-white/30 block uppercase mt-0.5">
                    IVA y Envío incluidos
                  </span>
                </div>
              </div>

              {/* Security info */}
              <div className="border-t border-white/[0.05] pt-4 flex items-start gap-2.5">
                <Shield size={14} className="text-white/30 flex-shrink-0 mt-0.5" />
                <p className="font-code text-[8px] text-white/30 leading-normal uppercase">
                  Tus transacciones se procesan de forma encriptada a través de Stripe homologado PCI-DSS Level 1. STENCIL2 nunca almacena tu información bancaria.
                </p>
              </div>
            </div>

          </div>
        ) : (
          /* SUCCESS SCREEN */
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="max-w-xl mx-auto text-center border border-white/[0.06] bg-[#0c0c0c] rounded-xl p-8 md:p-12 shadow-2xl"
          >
            {/* Animated Check */}
            <div className="w-16 h-16 rounded-full bg-[#1C3B1C] border border-[#2c5c2c] flex items-center justify-center mx-auto mb-6 text-[#4caf50]">
              <Check size={28} strokeWidth={2.5} />
            </div>

            <p className="font-code text-[9px] tracking-[0.35em] text-[#C4822A] uppercase mb-2">¡PAGO PROCESADO CON ÉXITO!</p>
            <h1 className="font-bebas text-4xl md:text-5xl text-white tracking-wide uppercase mb-6 leading-none">GRACIAS POR TU COMPRA</h1>

            {/* Order summary box */}
            {createdOrder && (
              <div className="border border-white/[0.05] bg-black p-5 rounded-lg text-left mb-8 space-y-3 font-code text-[10px] uppercase">
                <div className="flex justify-between text-white/30">
                  <span>NÚMERO DE PEDIDO:</span>
                  <span className="text-[#C4822A] font-bold">{createdOrder.id}</span>
                </div>
                {createdOrder.stripeId && (
                  <div className="flex justify-between text-white/30">
                    <span>ID TRANSACCIÓN:</span>
                    <span className="text-white/50">{createdOrder.stripeId}</span>
                  </div>
                )}
                <div className="flex justify-between text-white/30">
                  <span>FECHA DEL PEDIDO:</span>
                  <span className="text-white/70">{createdOrder.date}</span>
                </div>
                <div className="flex justify-between text-white/30">
                  <span>MÉTODO DE ENVÍO:</span>
                  <span className="text-white/70">LOCKER / PUNTO PACK INPOST (3-4 DÍAS)</span>
                </div>
                <div className="flex justify-between text-white/30">
                  <span>TOTAL PAGADO:</span>
                  <span className="text-white font-bold">{createdOrder.total.toFixed(2)} EUR</span>
                </div>
                
                {/* Loyalty points rewards alert */}
                <div className="border-t border-white/[0.05] pt-3 flex items-center gap-2 text-[#4caf50]">
                  <Sparkles size={13} className="animate-pulse flex-shrink-0" />
                  <span>+{createdOrder.pointsEarned} PUNTOS DE LEALTAD OBTENIDOS</span>
                </div>
              </div>
            )}

            <p className="font-code text-[11px] leading-relaxed text-white/40 mb-8 uppercase">
              Hemos enviado un correo de confirmación de pedido a <span className="text-white/80">{formEmail}</span> con los detalles de la compra. En un plazo de 3 a 4 días recibirás tu código QR por correo electrónico o SMS para retirar tus gafas en el Locker InPost más cercano.
            </p>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row gap-3.5 justify-center">
              <Link
                href="/cuenta"
                className="font-code text-[10px] tracking-widest text-black bg-white hover:bg-white/80 px-8 py-3.5 transition-colors uppercase font-bold rounded-sm"
              >
                VER MIS PEDIDOS
              </Link>
              <Link
                href="/tienda"
                className="font-code text-[10px] tracking-widest text-white border border-white/20 hover:border-white/50 px-8 py-3.5 transition-colors uppercase font-bold rounded-sm bg-white/[0.02]"
              >
                SEGUIR COMPRANDO
              </Link>
            </div>
          </motion.div>
        )}
      </main>

      <Footer />
    </div>
  )
}
