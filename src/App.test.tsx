import '@testing-library/jest-dom/vitest'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'

Object.defineProperty(window, 'scrollTo', {
  value: () => undefined,
  writable: true,
})

describe("Pritika's Little Universe", () => {
  it('renders the welcome portal', () => {
    window.history.pushState({}, '', '/')
    render(<App />)
    expect(screen.getByText('Hey Pritika!')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /enter my universe/i })).toBeInTheDocument()
  })

  it('renders the universe map', () => {
    window.history.pushState({}, '', '/universe')
    render(<App />)
    expect(screen.getByText('Your little universe')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /visit little letter/i })).toBeInTheDocument()
  })
})
