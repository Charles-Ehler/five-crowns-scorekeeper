// The seven pips as drawings. Unicode suit characters turn into emoji on
// some phones and change shape with the font.
const SHAPES = {
  heart: 'M12 21C5 15.5 2 12 2 8.2 2 5.2 4.3 3 7 3c2 0 3.9 1.1 5 3 1.1-1.900 3-3 5-3 2.700 0 5 2.200 5 5.200 0 3.800-3 7.300-10 12.800Z',
  diamond: 'M12 1.500 20 12l-8 10.500L4 12Z',
  spade: 'M12 2c6 5 9.500 8.200 9.500 12 0 2.800-2.100 4.700-4.500 4.700-1.500 0-2.900-.7-3.900-1.900.2 2.200.9 3.900 2.400 5.200h-7c1.500-1.300 2.200-3 2.400-5.200-1 1.200-2.400 1.900-3.900 1.900-2.400 0-4.500-1.900-4.500-4.700C2.500 10.200 6 7 12 2Z',
  club: 'M12 1.800a4.700 4.700 0 0 1 3.700 7.600 4.800 4.800 0 1 1-2.600 7.300c.2 2.200.9 4 2.400 5.300h-7c1.500-1.300 2.200-3.100 2.400-5.300a4.800 4.800 0 1 1-2.600-7.300A4.700 4.700 0 0 1 12 1.800Z',
  star: 'm12 1.500 3.100 6.900 7.400.8-5.500 5.100 1.500 7.400L12 18l-6.500 3.700L7 14.300 1.500 9.200l7.400-.8Z',
  violet: 'M2 6.500 7 11l5-8 5 8 5-4.500-2 11.500H4Zm2 13h16V22H4Z',
  // Not a suit: the flag, for the History tab.
  flag: 'M1 3h4v18H1ZM7 3h4v18H7ZM13 3h4v18h-4ZM19 3h4v18h-4Z',
  tangerine: 'M12 1.500a2 2 0 0 1 2 2v.4c3.300.9 5.200 3.700 5.200 7.300 0 3.500.8 5.200 2.800 7.300H2c2-2.100 2.800-3.800 2.800-7.300 0-3.600 1.900-6.400 5.200-7.300v-.4a2 2 0 0 1 2-2ZM9 20h6a3 3 0 0 1-6 0Z',
};

export default function Pip({ suit, className = 'h-[1em] w-[1em]', style }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={`shrink-0 ${className}`} style={style}>
      <path d={SHAPES[suit]} />
    </svg>
  );
}
export const CrownPip = (props) => <Pip suit="violet" {...props} />;
