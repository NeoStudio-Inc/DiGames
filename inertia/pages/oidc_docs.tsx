import { IdentityShell, scopeLabels } from '~/storefront/identity_shell'

export default function OidcDocs() {
  return (
    <IdentityShell title="Інтеграція DGames ID">
      <section className="sf-personal-panel sf-personal-form">
        <h2>Зареєструйте застосунок</h2>
        <p>
          Відкрийте проєкт у кабінеті розробника, перейдіть у DGames ID і створіть клієнта. Вкажіть
          точні redirect URI та потрібні дозволи. Серверний клієнт зберігає секрет на сервері.
          Desktop-клієнт використовує PKCE без секрету.
        </p>
        <p>
          Адреси протоколу, ключі підпису та підтримувані параметри доступні у{' '}
          <a href="/.well-known/openid-configuration">конфігурації OpenID Connect</a>.
        </p>
      </section>
      <section className="sf-personal-panel sf-personal-form">
        <h2>Authorization Code і PKCE S256</h2>
        <p>
          Для кожного входу згенеруйте випадкові state, nonce та code_verifier. Обчисліть
          code_challenge як SHA-256 від code_verifier у форматі Base64URL. Відкрийте URL авторизації
          в системному браузері.
        </p>
        <pre className="sf-real-description">
          {
            'GET /oauth/authorize?response_type=code&client_id=CLIENT_ID&redirect_uri=ENCODED_URI&scope=openid%20license.read&state=STATE&nonce=NONCE&code_challenge=CHALLENGE&code_challenge_method=S256'
          }
        </pre>
        <p>
          Desktop може прийняти відповідь на 127.0.0.1 або ::1. Закрийте локальний приймач після
          відповіді. У вебзастосунку звірте state із серверною сесією. У разі відмови приходить
          access_denied.
        </p>
        <pre className="sf-real-description">
          {
            'POST /oauth/token\nContent-Type: application/x-www-form-urlencoded\n\ngrant_type=authorization_code&client_id=CLIENT_ID&code=CODE&redirect_uri=ENCODED_URI&code_verifier=VERIFIER'
          }
        </pre>
        <p>
          Конфіденційні клієнти додають HTTP Basic з Client ID і секретом. Перевіряйте підпис ID
          token через JWKS, issuer, audience, строк дії та nonce стандартною бібліотекою. Код діє 60
          секунд і використовується один раз.
        </p>
      </section>
      <section className="sf-personal-panel sf-personal-form">
        <h2>Дозволи й токени</h2>
        <ul>
          {Object.entries(scopeLabels).map(([scope, label]) => (
            <li key={scope}>
              <code>{scope}</code> · {label}
            </li>
          ))}
        </ul>
        <p>
          Access token діє 15 хвилин. Для довготривалого доступу запросіть offline_access зі згодою
          користувача. Оновіть токен через grant_type=refresh_token і збережіть новий refresh token
          замість попереднього. Для виходу з інтеграції відкличте токен через POST /oauth/revoke.
        </p>
        <pre className="sf-real-description">
          {'GET /api/v1/licenses/me\nAuthorization: Bearer ACCESS_TOKEN'}
        </pre>
        <p>
          API перевіряє ліцензію на продукт, до якого прив’язаний клієнт. Коди відповіді включають
          invalid_token, insufficient_scope, LICENSE_NOT_FOUND, LICENSE_EXPIRED, LICENSE_SUSPENDED
          та LICENSE_REVOKED.
        </p>
        <p>
          Не записуйте токени в журнали. Критичний доступ до серверних ресурсів перевіряйте на
          сервері. Перевірка у клієнті сама по собі не захищає виконуваний файл від модифікацій.
        </p>
      </section>
    </IdentityShell>
  )
}
