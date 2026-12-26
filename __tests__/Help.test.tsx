import { render, screen } from '@testing-library/react'
import { Help } from '@/components/Help'
import kudenToAbc, { SPELLINGS } from '@/components/hooks/kudenToAbc'

// Wikimedia only serves these thumbnail widths reliably; others fail to load.
const STANDARD_WIDTHS = [20, 40, 60, 120, 250, 330, 500, 960, 1280, 1920, 3840]

describe('Help', () => {
  it('requests every help image in a width that Wikimedia serves', () => {
    render(<Help />)
    const images = screen
      .getAllByRole<HTMLImageElement>('img')
      .filter((image) => image.src.includes('wikimedia'))
    expect(images).toHaveLength(9)

    for (const image of images) {
      const url = new URL(image.src, 'http://localhost').searchParams.get('url')
      const width = Number(url?.match(/\/(\d+)px-/)?.[1])
      expect(STANDARD_WIDTHS).toContain(width)
    }
  })

  it('shows a spelling that the translator draws with the length in the picture', () => {
    render(<Help />)
    const lengths: Record<string, string> = {
      whole: '4', half: '2', quarter: '', eighth: '/',
      sixteenth: '//', 'thirty-second': '1/8', 'sixty-fourth': '1/16',
    }
    for (const [name, length] of Object.entries(lengths)) {
      const image = screen.getByAltText(`music notation ${name} note`)
      const spellings = image.parentElement!.parentElement!.textContent!.split(' ')
      const drawn = spellings.map((kuden) => kudenToAbc(kuden).split('\n').pop()!.replace('|', ''))
      const rim = name === 'whole' || name === 'half' ? '!style=rhythm!' : '!style=x!'
      expect(drawn).toEqual(['c', 'A', `${rim}c`, `${rim}A`].map((note) => note + length))
    }
  })

  it.each([false, true])('explains every spelling and the sections (compact: %s)', (compact) => {
    const { container } = render(<Help compact={compact} />)
    const texts = [...container.querySelectorAll('*')].flatMap((element) =>
      [...element.childNodes].filter(({ nodeType }) => nodeType === Node.TEXT_NODE)
    )
    const words = texts.flatMap(({ textContent }) => textContent!.toLowerCase().split(/[\s,]+|\.(?=\s|$)/))
    expect(words).toEqual(expect.arrayContaining(SPELLINGS))
    expect(container.textContent).toContain('[Part A]')
  })
})
