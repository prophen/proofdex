import Image from "next/image";
import Link from "next/link";

export function Brand() {
  return (
    <header className="brand">
      <Link href="/">
        <Image src="/peek/Peek-header.svg" width={180} height={31} alt="ProofDex" unoptimized />
      </Link>
    </header>
  );
}
