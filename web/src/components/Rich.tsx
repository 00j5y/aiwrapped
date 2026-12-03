// Affiche un texte où les passages **...** sont mis en valeur (sans innerHTML)
export function Rich({ text, strong = 'font-semibold text-white' }: { text: string; strong?: string }) {
  return (
    <>
      {text.split(/\*\*(.+?)\*\*/g).map((part, i) =>
        i % 2 ? <strong key={i} className={strong}>{part}</strong> : part,
      )}
    </>
  );
}
