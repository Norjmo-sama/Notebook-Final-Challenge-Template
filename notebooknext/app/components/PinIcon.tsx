import Image from "next/image";

export default function PinIcon({ filled, className = "" }: { filled: boolean; className?: string }) {
  return (
    <Image
      src={filled ? "/solid_pin.svg" : "/outline_pin.svg"}
      alt=""
      width={10}
      height={16}
      className={className}
    />
  );
}
