# Italy Flat-Rate Tax Calculator 2026 (Regime Forfettario)

**How much do you actually keep as a freelancer under Italy's flat-rate scheme?** Enter your revenue and see your taxes, INPS contributions and net monthly income in 10 seconds.

**[Try it online](https://giuliozanatta.github.io/calcolatore-forfettario/)** ([versione italiana](https://giuliozanatta.github.io/calcolatore-forfettario/it/)) · free · no sign-up · no ads · your data never leaves your browser

## What it calculates

- Taxable income using the **profitability coefficient** of your activity (40%–86%)
- **INPS contributions**: Gestione Separata, Artigiani, Commercianti (with the 35% reduction) or a custom amount for other pension funds
- **Substitute tax** at 15%, or 5% for new businesses (first 5 years)
- **Net yearly and monthly income** and effective tax rate
- **Payment schedule over two years**: every payment with its date, as it really happens
  - INPS fixed contributions in 4 instalments (16 May, 20 August, 16 November, 16 February)
  - 30 June: balance of last year's tax (minus the advances you already paid) + 1st advance
  - 30 November: 2nd advance
  - Advances by the historical method (50% + 50% for forfettari, with the €51.65 and €257.52 thresholds), INPS Gestione Separata and above-minimum contributions included
  - Shows credits when last year's advances were higher than the tax due
- Warning if you exceed the €85,000 revenue limit
- Shareable link: the inputs are saved in the URL

## Why

Online simulators are full of ads, ask for your email, are only in Italian or are stuck on old rules. This is a static HTML page you can check line by line, updated every year. Useful for Italian freelancers and for expats moving to Italy.

## Run it locally

Download the repository and open `index.html` in your browser. Nothing to install.

Tests: `node test/calc.test.js`

## Updating the parameters

All yearly values (INPS rates, minimum income, revenue limit) live in a single `PARAMETRI` object in [`calc.js`](calc.js). A pull request with the source (INPS circular) is the fastest way to contribute.

## Disclaimer

This is a **rough estimate** and does not replace an accountant. Simplifications: deducted contributions are those of the same year (in reality you deduct those paid during the year); the INPS maximum income, the forecast method for advances (metodo previsionale), the concordato preventivo biennale and specific professional pension funds are not modelled. In the schedule, years after the current one use the current INPS parameters.

## Support the project

The calculator stays free and ad-free. If it saved you time (or a call to your accountant), you can buy me a coffee:

**[Donate with PayPal](https://www.paypal.com/qrcodes/p2pqrc/5KGJGCN5K3Y22)**

A star on the repository also helps other people find it.

## License

MIT
