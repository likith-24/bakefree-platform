import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowRight, BellRing, CakeSlice, MapPin, Sparkles, Truck } from 'lucide-react'
import { useCustomerAppContext } from '../../app/CustomerAppContext.jsx'
import './delivery-unavailable.css'

export function DeliveryUnavailable() {
  const {
    delivery,
    deliveryCity,
    deliveryCities,
    notify,
    prefs,
    setDelivery,
    setDrawer,
  } = useCustomerAppContext()
  const [cityDraft, setCityDraft] = useState(deliveryCity)
  const reduceMotion = useReducedMotion() || Boolean(prefs.reducedMotion)

  useEffect(() => setCityDraft(deliveryCity), [delivery, deliveryCity])

  function checkCity(event) {
    event.preventDefault()
    const city = cityDraft.trim().replace(/\s+/g, ' ')
    if (!city) return
    setDelivery(city)
    if (deliveryCities.some((available) => available.toLocaleLowerCase() === city.toLocaleLowerCase())) {
      notify(`Good news — BakeFree delivers in ${city}.`)
    }
  }

  return (
    <section className="coverage-page" aria-labelledby="coverage-title">
      <div className="coverage-grid" aria-hidden="true" />
      <div className="coverage-orbit-scene" aria-hidden="true">
        <div className={`coverage-orbit coverage-orbit-one${reduceMotion ? ' motion-paused' : ''}`} />
        <div className={`coverage-orbit coverage-orbit-two${reduceMotion ? ' motion-paused' : ''}`} />
        <motion.div
          className="coverage-portal"
          animate={reduceMotion ? undefined : { y: [0, -9, 0], rotateX: [0, 4, 0] }}
          transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
        >
          <span className="coverage-portal-glow" />
          <span className="coverage-portal-icon"><CakeSlice size={42} strokeWidth={1.4} /></span>
          <span className="coverage-pin"><MapPin size={17} fill="currentColor" /></span>
        </motion.div>
        <motion.span className="coverage-star coverage-star-one" animate={reduceMotion ? undefined : { scale: [0.7, 1.1, 0.7], opacity: [0.45, 1, 0.45] }} transition={{ duration: 2.8, repeat: Infinity }}><Sparkles size={20} /></motion.span>
        <motion.span className="coverage-star coverage-star-two" animate={reduceMotion ? undefined : { y: [0, -8, 0] }} transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}><Sparkles size={14} /></motion.span>
      </div>

      <div className="coverage-copy">
        <div className="coverage-eyebrow"><span /><Truck size={15} /> BAKEFREE DELIVERY NETWORK</div>
        <h1 id="coverage-title">A little sweetness is <em>on its way.</em></h1>
        <p className="coverage-lead">
          We haven’t reached <strong>{deliveryCity || 'your city'}</strong> just yet.
          Our bakers are getting ready to bring fresh favorites to more neighborhoods.
        </p>

        <form className="coverage-city-form" onSubmit={checkCity}>
          <label htmlFor="coverage-city">Check another city</label>
          <div className="coverage-city-field">
            <MapPin size={18} />
            <input id="coverage-city" value={cityDraft} onChange={(event) => setCityDraft(event.target.value)} placeholder="Enter your city" maxLength={80} />
            <button type="submit" aria-label="Check delivery city"><ArrowRight size={19} /></button>
          </div>
        </form>

        {deliveryCities.length > 0 ? (
          <div className="coverage-available">
            <p>Currently delivering in</p>
            <div className="coverage-city-chips">
              {deliveryCities.slice(0, 8).map((city) => (
                <button key={city} type="button" onClick={() => setDelivery(city)}>{city}</button>
              ))}
              {deliveryCities.length > 8 && <button type="button" onClick={() => setDrawer('location')}>+{deliveryCities.length - 8} more</button>}
            </div>
          </div>
        ) : (
          <div className="coverage-paused"><BellRing size={16} /> Delivery is taking a short pause while we prepare our next service areas.</div>
        )}

        <button className="coverage-location-link" type="button" onClick={() => setDrawer('location')}>
          <MapPin size={15} /> Browse delivery locations
        </button>
        <p className="coverage-current">Your selected location: {delivery}</p>
      </div>
    </section>
  )
}
