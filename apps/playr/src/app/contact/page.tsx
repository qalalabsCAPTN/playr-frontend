"use client"

import React, { useState } from "react"
import Link from "next/link"

export default function ContactPage() {
  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [email, setEmail] = useState("")
  const [subject, setSubject] = useState("")
  const [message, setMessage] = useState("")
  const [status, setStatus] = useState("")
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setStatus("")
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ firstName, lastName, email, subject, message })
      })
      if (res.ok) {
        setStatus("Message sent. Support will reply by email.")
        setFirstName("")
        setLastName("")
        setEmail("")
        setSubject("")
        setMessage("")
      } else {
        const data = await res.json()
        setStatus(data.error || "Could not send that. Try again.")
      }
    } catch (e) {
      console.error(e)
      setStatus("Could not send that. Try again.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page" style={{ paddingBottom: 48 }}>
      <section className="page-hero">
        <span className="page-hero__kicker">Support</span>
        <h1>Contact playR</h1>
        <p>Questions about an order, a size, or a team order.</p>
      </section>

      <div className="split-2">
        <div className="infocard">
          <h3>Email</h3>
          <p><a href="mailto:support@playr.in">support@playr.in</a></p>
          <h3>Phone</h3>
          <p>
            <a href="tel:+918448441388">+91 84484 41388</a>
            <br />
            Mon–Fri, 9am–6pm IST
          </p>
          <h3>WhatsApp</h3>
          <p><a href="https://wa.me/918448441388">Text the same number</a></p>
          <p>
            <Link href="/b2b">Team and bulk orders</Link>
          </p>
        </div>

        <form className="infocard" onSubmit={handleSubmit} style={{ gap: 16 }}>
          <h3>Send a note</h3>
          {status && <p>{status}</p>}
          <div className="b2b-form__grid">
            <div className="b2b-field">
              <label htmlFor="contact-first">First name</label>
              <input id="contact-first" required value={firstName} onChange={(e) => setFirstName(e.target.value)} />
            </div>
            <div className="b2b-field">
              <label htmlFor="contact-last">Last name</label>
              <input id="contact-last" required value={lastName} onChange={(e) => setLastName(e.target.value)} />
            </div>
            <div className="b2b-field b2b-field--full">
              <label htmlFor="contact-email">Email</label>
              <input id="contact-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="b2b-field b2b-field--full">
              <label htmlFor="contact-subject">Subject or order number</label>
              <input id="contact-subject" value={subject} onChange={(e) => setSubject(e.target.value)} />
            </div>
            <div className="b2b-field b2b-field--full">
              <label htmlFor="contact-message">Message</label>
              <textarea id="contact-message" required rows={5} value={message} onChange={(e) => setMessage(e.target.value)} />
            </div>
          </div>
          <button type="submit" className="pill" disabled={loading}>
            {loading ? "Sending" : "Send"}
          </button>
        </form>
      </div>
    </div>
  )
}
