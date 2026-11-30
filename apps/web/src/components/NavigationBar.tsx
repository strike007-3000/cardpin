import Logo from "../app/logo";

interface NavigationBarProps {
  isScrolled?: boolean;
}

export default function NavigationBar({ isScrolled = false }: NavigationBarProps) {
  return (
    <header className={isScrolled ? "scrolled-header" : ""}>
      <div className="logo-header">
        <Logo />
        <h1 className="brand-name">CardPin</h1>
      </div>
      <p className="subtitle">
        Pick the card in your wallet that returns the most for this purchase
      </p>
    </header>
  );
}
