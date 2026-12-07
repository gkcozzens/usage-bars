# usage-bars

A Claude Code mod that shows your **session (5-hour)** and **weekly (7-day)** usage limits as two live bars:

- a small **Usage** widget beside the chat (desktop app) or a pane (terminal), each bar with its percentage and when it resets;
- a one-line version **above the prompt**.

Bars turn amber from 70% and red from 90%. They update after every reply and whenever a limit moves a whole point. `/usage-bars` reopens the widget if you close it. Usage limits only exist on a Claude subscription; elsewhere it shows "waiting for the first reading".

## Install

At the prompt of a terminal session:

```
/plugin install usage-bars --marketplace gkcozzens/usage-bars
```

Answer `y` to add the marketplace, then pick a scope.

From a shell:

```bash
claude plugin install usage-bars --marketplace gkcozzens/usage-bars
```

This repository is private: you need access to it and GitHub set up on your computer to install.
