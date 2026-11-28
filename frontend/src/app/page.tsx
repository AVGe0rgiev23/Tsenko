import Link from "next/link";
import { CityPicker } from "@/components/CityPicker";

export default function Home() {
  return (
    <>
      <h1>Бележката не лъже.</h1>
      <p>
        Държавата събира цените в големите вериги всеки ден, но никой не ги проверява. Ние ги
        проверяваме.
      </p>
      <CityPicker />
      <ul>
        <li>
          <Link href="/basket">Колко струва моята кошница?</Link>
        </li>
        <li>
          <Link href="/receipt">Провери касова бележка</Link>
        </li>
      </ul>
    </>
  );
}
