import { Placeholder } from '@/components/Placeholder';

export default function BasketScreen() {
  return (
    <Placeholder title="Моята кошница" owner="Лея · Л1, Л2">
      Избор на продукти (GET /products?city=), после резултат (POST /basket): „Надплащаш до X €“,
      скалата с магазините и непълните кошници.
    </Placeholder>
  );
}
