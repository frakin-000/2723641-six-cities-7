import { NewOffer } from '../../types/types';
import { useState } from 'react';

import { CITIES, CITY_LOCATIONS, OFFER_LIMITS } from '../../const';
import OfferForm from '../../components/offer-form/offer-form';
import { useAppDispatch } from '../../hooks';
import { postOffer } from '../../store/action';

const createEmptyOffer = (): NewOffer => ({
  title: '',
  description: '',
  publicationDate: new Date().toISOString(),
  images: Array(OFFER_LIMITS.imageCount).fill(''),
  city: { name: CITIES[0], location: CITY_LOCATIONS[CITIES[0]] },
  previewImage: '',
  isPremium: false,
  type: 'apartment',
  bedrooms: OFFER_LIMITS.bedrooms.min,
  maxAdults: OFFER_LIMITS.maxAdults.min,
  price: OFFER_LIMITS.price.min,
  goods: [],
  location: CITY_LOCATIONS[CITIES[0]],
});

const AddOffer = (): JSX.Element | null => {
  const dispatch = useAppDispatch();
  const [emptyOffer] = useState(createEmptyOffer);

  const handleFormSubmit = async (offerData: NewOffer) => {
    await dispatch(postOffer(offerData)).unwrap();
  };

  return (
    <main className="page__main">
      <div className="container">
        <section>
          <h1>Add new offer</h1>
          <OfferForm offer={emptyOffer} onSubmit={handleFormSubmit} />
        </section>
      </div>
    </main>
  );
};

export default AddOffer;
