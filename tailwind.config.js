/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{tsx,html}"],
  darkMode: "media",
  theme: {
    extend: {
      colors: {
        "wikidata-green": "#339966",
        "wikidata-blue": "#006699",
        "wikidata-red": "#990000"
      }
    }
  }
}
