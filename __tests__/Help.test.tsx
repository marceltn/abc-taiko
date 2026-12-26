import { render, screen } from '@testing-library/react'
import { Help } from '@/components/Help'

// Wikimedia only serves these thumbnail widths reliably; others fail to load.
const STANDARD_WIDTHS = [20, 40, 60, 120, 250, 330, 500, 960, 1280, 1920, 3840]

describe('Help', () => {
  it('requests every help image in a width that Wikimedia serves', () => {
    render(<Help />)
    const images = screen.getAllByRole<HTMLImageElement>('img')
    expect(images).toHaveLength(6)

    for (const image of images) {
      const url = new URL(image.src, 'http://localhost').searchParams.get('url')
      const width = Number(url?.match(/\/(\d+)px-/)?.[1])
      expect(STANDARD_WIDTHS).toContain(width)
    }
  })
})
