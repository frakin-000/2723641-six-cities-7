import type { FormEvent, MouseEvent, ChangeEvent } from 'react';
import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { Link } from 'react-router-dom';

import type { CityName, UserRegister } from '../../types/types';
import { useAppDispatch } from '../../hooks';
import { registerUser } from '../../store/action';
import { getRandomElement } from '../../utils';
import { AppRoute, AVATAR_MIME_TYPES, CITIES, REGISTRATION_LIMITS } from '../../const';
import { setCity } from '../../store/site-process/site-process';

const Register = (): JSX.Element => {
  const dispatch = useAppDispatch();
  const [avatar, setAvatar] = useState<File | undefined>();
  const [previewUrl, setPreviewUrl] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!avatar) {
      setPreviewUrl('');
      return;
    }
    const url = URL.createObjectURL(avatar);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [avatar]);

  const handleAvatarUpload = (evt: ChangeEvent<HTMLInputElement>) => {
    if (!evt.target.files) {
      return;
    }
    const file = evt.target.files[0];
    if (file && (!AVATAR_MIME_TYPES.includes(file.type) || file.size > REGISTRATION_LIMITS.avatarSize)) {
      toast.warn('Выберите JPG или PNG размером не более 2 МиБ');
      evt.target.value = '';
      setAvatar(undefined);
      return;
    }
    setAvatar(file);
  };

  const handleFormSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) {
      return;
    }
    const formData = new FormData(e.currentTarget);
    const data: UserRegister = {
      name: String(formData.get('name')),
      email: String(formData.get('email')),
      password: String(formData.get('password')),
      isPro: formData.has('isPro'),
      avatar,
    };
    setIsSubmitting(true);
    try {
      await dispatch(registerUser(data)).unwrap();
    } catch {
      return;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLinkClick = (e: MouseEvent<HTMLAnchorElement>) => {
    const cityName = e.currentTarget.textContent as CityName;
    dispatch(setCity(cityName));
  };

  return (
    <main className="page__main page__main--login">
      <div className="page__login-container container">
        <section className="login">
          <h1 className="login__title">Sign up</h1>
          <form className="login__form form register-form" action="#" method="post" onSubmit={handleFormSubmit}>
            <div className="login__input-wrapper form__input-wrapper">
              <label className="visually-hidden">Name</label>
              <input
                className="login__input form__input"
                type="text"
                name="name"
                placeholder="Name"
                required
                minLength={REGISTRATION_LIMITS.name.min}
                maxLength={REGISTRATION_LIMITS.name.max}
              />
            </div>
            <div className="login__input-wrapper form__input-wrapper">
              <label className="visually-hidden">E-mail</label>
              <input
                className="login__input form__input"
                type="email"
                name="email"
                placeholder="Email"
                required
              />
            </div>
            <div className="login__input-wrapper form__input-wrapper">
              <label className="visually-hidden">Password</label>
              <input
                className="login__input form__input"
                type="password"
                name="password"
                placeholder="Password"
                required
                minLength={REGISTRATION_LIMITS.password.min}
                maxLength={REGISTRATION_LIMITS.password.max}
              />
            </div>
            <div
              className="login__input-wrapper form__input-wrapper register-form__avatar-wrapper"
            >
              <input
                className="visually-hidden"
                type="file"
                name="avatar"
                id="avatar"
                accept={AVATAR_MIME_TYPES.join(', ')}
                onChange={handleAvatarUpload}
              />
              <label htmlFor="avatar" className="register-form__avatar-label">
                {avatar ? (
                  <img
                    src={previewUrl}
                    alt="Avatar preview"
                    className="register-form__avatar-preview"
                  />
                ) : (
                  'Upload avatar'
                )}
              </label>
            </div>
            <div className="register-form__is-pro-wrapper">
              <input
                type="checkbox"
                name="isPro"
                id="isPro"
              />
              <label htmlFor="isPro" className="register-form__is-pro-label">
          Create pro account
              </label>
            </div>
            <button
              className="login__submit form__submit button"
              disabled={isSubmitting}
              type="submit"
            >
                Sign up
            </button>
          </form>
        </section>
        <section className="locations locations--login locations--current">
          <div className="locations__item">
            <Link className="locations__item-link" onClick={handleLinkClick} to={AppRoute.Root}>
              <span>{getRandomElement<CityName>(CITIES)}</span>
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
};

export default Register;
