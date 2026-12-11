import { FormEvent, useCallback, useState } from 'react';
import Select, { SingleValue } from 'react-select';
import { toast } from 'react-toastify';

import type { City, CityName, Location, NewOffer, Type } from '../../types/types';
import LocationPicker from '../location-picker/location-picker';
import { CITIES, CITY_LOCATIONS, GOODS, OFFER_LIMITS, TYPES } from '../../const';
import { capitalize } from '../../utils';

const MILLISECONDS_PER_MINUTE = 60000;
const LOCAL_DATE_TIME_LENGTH = 23;

const toLocalDateTime = (value: string): string => {
  const date = new Date(value);
  const localTime = date.getTime() - date.getTimezoneOffset() * MILLISECONDS_PER_MINUTE;
  return new Date(localTime).toISOString().slice(0, LOCAL_DATE_TIME_LENGTH);
};

const getCity = (value: FormDataEntryValue | null): City => {
  const name = CITIES.find((city) => city === value) || CITIES[0];
  return { name, location: CITY_LOCATIONS[name] };
};

const parseOfferForm = (formData: FormData, location: Location): NewOffer => ({
  title: String(formData.get('title')),
  description: String(formData.get('description')),
  publicationDate: new Date(String(formData.get('publicationDate'))).toISOString(),
  city: getCity(formData.get('cityName')),
  previewImage: String(formData.get('previewImage')),
  images: Array.from({ length: OFFER_LIMITS.imageCount }, (_, index) => String(formData.get(`image-${index}`))),
  isPremium: formData.has('isPremium'),
  type: String(formData.get('type')) as Type,
  bedrooms: Number(formData.get('bedrooms')),
  maxAdults: Number(formData.get('maxAdults')),
  price: Number(formData.get('price')),
  goods: GOODS.filter((good) => formData.has(`good-${good}`)),
  location,
});

type OfferFormProps = {
  offer: NewOffer;
  onSubmit: (offerData: NewOffer) => Promise<void>;
};

const OfferForm = ({ offer, onSubmit }: OfferFormProps): JSX.Element => {
  const [chosenLocation, setChosenLocation] = useState(offer.location);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleCityChange = (option: SingleValue<{ value: CityName; label: CityName }>) => {
    if (option) {
      setChosenLocation(CITY_LOCATIONS[option.value]);
    }
  };

  const handleLocationChange = useCallback(
    ({ lat, lng }: { lat: number; lng: number }) => setChosenLocation({ latitude: lat, longitude: lng }), []
  );

  const handleFormSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }
    const formData = new FormData(event.currentTarget);
    const data = parseOfferForm(formData, chosenLocation);
    if (data.goods.length === 0) {
      toast.warn('Выберите хотя бы одно удобство');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(data);
    } catch {
      return;
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form className="form offer-form" action="#" method="post" onSubmit={handleFormSubmit}>
      <fieldset className="title-fieldset">
        <div className="form__input-wrapper">
          <label htmlFor="title" className="title-fieldset__label">Title</label>
          <input className="form__input title-fieldset__text-input" placeholder="Title" name="title" id="title"
            required minLength={OFFER_LIMITS.title.min} maxLength={OFFER_LIMITS.title.max} defaultValue={offer.title}
          />
        </div>
        <div className="title-fieldset__checkbox-wrapper">
          <input className="form__input" type="checkbox" name="isPremium" id="isPremium" defaultChecked={offer.isPremium} />
          <label htmlFor="isPremium" className="title-fieldset__checkbox-label">Premium</label>
        </div>
      </fieldset>
      <div className="form__input-wrapper">
        <label htmlFor="description" className="offer-form__label">Description</label>
        <textarea className="form__input offer-form__textarea" placeholder="Description" name="description" id="description"
          required minLength={OFFER_LIMITS.description.min} maxLength={OFFER_LIMITS.description.max} defaultValue={offer.description}
        />
      </div>
      <div className="form__input-wrapper">
        <label htmlFor="publicationDate" className="offer-form__label">Publication date</label>
        <input className="form__input offer-form__text-input" type="datetime-local" name="publicationDate" id="publicationDate"
          required step="0.001" defaultValue={toLocalDateTime(offer.publicationDate)}
        />
      </div>
      <div className="form__input-wrapper">
        <label htmlFor="previewImage" className="offer-form__label">Preview Image</label>
        <input className="form__input offer-form__text-input" type="url" placeholder="Preview image" name="previewImage"
          id="previewImage" required defaultValue={offer.previewImage}
        />
      </div>
      {Array.from({ length: OFFER_LIMITS.imageCount }, (_, index) => (
        <div className="form__input-wrapper" key={index}>
          <label htmlFor={`image-${index}`} className="offer-form__label">Photo {index + 1}</label>
          <input className="form__input offer-form__text-input" type="url" name={`image-${index}`} id={`image-${index}`}
            required defaultValue={offer.images[index]}
          />
        </div>
      ))}
      <fieldset className="type-fieldset">
        <div className="form__input-wrapper">
          <label htmlFor="type" className="type-fieldset__label">Type</label>
          <Select className="type-fieldset__select" classNamePrefix="react-select" name="type" inputId="type"
            defaultValue={{ value: offer.type, label: capitalize(offer.type) }}
            options={TYPES.map((type) => ({ value: type, label: capitalize(type) }))}
          />
        </div>
        <div className="form__input-wrapper">
          <label htmlFor="price" className="type-fieldset__label">Price</label>
          <input className="form__input type-fieldset__number-input" type="number" name="price" id="price" required
            min={OFFER_LIMITS.price.min} max={OFFER_LIMITS.price.max} step={1} defaultValue={offer.price}
          />
        </div>
        <div className="form__input-wrapper">
          <label htmlFor="bedrooms" className="type-fieldset__label">Bedrooms</label>
          <input className="form__input type-fieldset__number-input" type="number" name="bedrooms" id="bedrooms" required
            min={OFFER_LIMITS.bedrooms.min} max={OFFER_LIMITS.bedrooms.max} step={1} defaultValue={offer.bedrooms}
          />
        </div>
        <div className="form__input-wrapper">
          <label htmlFor="maxAdults" className="type-fieldset__label">Max adults</label>
          <input className="form__input type-fieldset__number-input" type="number" name="maxAdults" id="maxAdults" required
            min={OFFER_LIMITS.maxAdults.min} max={OFFER_LIMITS.maxAdults.max} step={1} defaultValue={offer.maxAdults}
          />
        </div>
      </fieldset>
      <fieldset className="goods-list">
        <h2 className="goods-list__title">Goods</h2>
        <ul className="goods-list__list">
          {GOODS.map((good) => (
            <li key={good} className="goods-list__item">
              <input type="checkbox" id={good} name={`good-${good}`} defaultChecked={offer.goods.includes(good)} />
              <label className="goods-list__label" htmlFor={good}>{good}</label>
            </li>
          ))}
        </ul>
      </fieldset>
      <div className="form__input-wrapper location-picker">
        <label htmlFor="cityName" className="location-picker__label">Location</label>
        <Select className="location-picker__select" classNamePrefix="react-select" name="cityName" inputId="cityName"
          defaultValue={{ value: offer.city.name, label: offer.city.name }}
          options={CITIES.map((city) => ({ value: city, label: city }))}
          onChange={handleCityChange}
        />
      </div>
      <LocationPicker onChange={handleLocationChange} location={chosenLocation} />
      <button className="form__submit button" type="submit" disabled={isSubmitting}>{isSubmitting ? 'Saving...' : 'Save'}</button>
    </form>
  );
};

export default OfferForm;
