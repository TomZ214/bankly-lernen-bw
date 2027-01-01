import React from 'react'

// Fino peeks over the a and n. The portrait uses the coordinates of the
// 600px banner illustration, but needs no image requests during startup.
export function LaunchFino() {
  return (
    <svg className="brand-fino" viewBox="40 -58 560 512" fill="#ff7714">
      <defs>
        <clipPath id="peek-line">
          <rect x="40" y="-58" width="560" height="489" />
        </clipPath>
        <linearGradient id="peek-fur" x1=".2" y1="0" x2=".8" y2="1">
          <stop stopColor="#ff8b1f" />
          <stop offset=".62" stopColor="#ff6711" />
          <stop offset="1" stopColor="#e94a08" />
        </linearGradient>
        <path id="peek-paw" d="M-50 6C-51-23-33-41-2-41S50-22 49 6C48 27 35 33 21 29Q1 39-19 29C-37 33-49 25-50 6Z" />
      </defs>
      <g clipPath="url(#peek-line)">
        <g className="brand-peek">
          <g className="brand-ear">
            <path d="M160 234Q109 112 177 18Q191-1 214 15Q275 58 303 112Z" />
            <path d="M142 128Q149 56 177 18Q191-1 214 15Q249 39 276 72Q243 55 215 87Q167 90 142 128" fill="#582517" />
            <path d="M173 189Q153 127 180 65Q187 49 202 63Q241 100 252 137Z" fill="#ff8f86" />
          </g>
          <path d="M387 122Q460 35 521 38Q542 38 546 65Q563 171 486 270Z" />
          <path d="M421 88Q477 38 521 38Q542 38 546 65Q555 118 542 169Q528 135 493 130Q478 85 421 88" fill="#582517" />
          <path d="M423 149Q473 94 507 87Q526 83 523 114Q517 179 479 232Z" fill="#ff8f86" />
          <path fill="url(#peek-fur)" d="M126 270Q135 145 267 110Q249 76 307 85C281 14 352 39 379 103Q494 127 511 294L536 318Q529 344 485 367L496 369C426 455 194 470 132 345L144 344Q113 315 111 290Z" />
          <path d="M267 110Q282 127 316 127Q270 147 267 110" fill="#d94806" />
          <path d="M190 177C187 163 226 133 242 135S199 189 190 177" fill="#ffb452" />
          <path fill="#fff1df" d="M117 299Q151 237 239 274Q302 228 357 288Q471 266 515 337L477 362L488 368C410 459 193 454 132 345L147 344Z" />
          <g fill="#ff987e">
            <ellipse cx="198" cy="296" rx="39" ry="22" />
            <ellipse cx="419" cy="327" rx="34" ry="23" />
          </g>
          <path fill="#692716" d="M235 170C244 148 275 148 282 169Q285 181 273 174Q258 163 241 174Q230 180 235 170ZM383 182C394 159 430 171 434 193Q435 205 423 195Q409 181 390 187Q380 190 383 182ZM288 266C294 259 313 259 321 267Q327 275 308 285Q294 290 288 274Z" />
          <g fill="#391911">
            <path d="M212 246C212 193 261 172 275 218C284 257 262 291 234 281Q211 275 212 246" fill="#fff" />
            <path d="M212 251C205 194 261 174 275 218C281 241 270 285 244 283C218 281 231 204 265 211C246 189 214 224 212 251" />
            <ellipse cx="263" cy="230" rx="8" ry="10" fill="white" />
            <g className="brand-eye">
              <path d="M354 272C365 200 429 198 425 256C421 299 373 330 357 287Z" fill="white" />
              <path d="M354 282C349 225 404 193 422 232C439 270 398 319 375 304C351 289 380 212 412 234C395 205 358 243 354 282" />
              <ellipse cx="408" cy="253" rx="9" ry="11" fill="white" />
            </g>
            <path className="brand-lid" d="M357 276Q391 233 423 281" fill="none" stroke="#391911" strokeWidth="14" strokeLinecap="round" />
          </g>
          <path fill="#96222b" d="M266 291Q304 313 346 297C348 344 314 399 289 384Q256 365 266 291" />
          <path fill="#fb5c69" d="M267 346Q299 304 341 331C328 376 303 399 284 379Q271 364 267 346" />
        </g>
      </g>
      <g className="brand-paws">
        {[210, 430].map((x) => (
          <g key={x} transform={`translate(${x} 417)`}>
            <use href="#peek-paw" fill="#b73904" y="5" />
            <use href="#peek-paw" fill="url(#peek-fur)" />
            <path d="M-21 29Q-26 20-20 11M20 29Q25 20 20 11" fill="none" stroke="#d34605" strokeWidth="6" strokeLinecap="round" />
          </g>
        ))}
      </g>
    </svg>
  )
}
