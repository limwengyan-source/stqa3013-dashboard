# -*- coding: utf-8 -*-
import os
import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns
import streamlit as st

st.set_page_config(
    page_title="STQA3013 Interactive Backtesting & Portfolio Dashboard",
    layout="wide",
)

INITIAL_CAPITAL = 10000.0
RISK_FREE_RATE = 0.03
TRANSACTION_COST = 0.0015
EXECUTION_LAG = 1

FILES = {
    "FBMKLCI": "FBMKLCI.csv",
    "FCPO": "FCPO.csv",
    "GOLD": "GOLD.csv",
    "MAYBANK": "MAYBANK.csv",
    "TENAGA": "TENAGA.csv",
    "BITCOIN": "BITCOIN.csv",
    "ABF": "ABF.csv",
}

PERIOD_BOUNDS = {
    "Training": ("2016-01-01", "2024-12-31"),
    "Validation": ("2025-01-01", "2025-12-31"),
    "Forward Test": ("2026-01-01", "2026-09-30"),
}

PERIOD_CSV_MAP = {
    "Training": "training",
    "Validation": "validation",
    "Forward Test": "forward",
}


def get_annual_factor(asset: str) -> int:
    return 365 if asset.upper() == "BITCOIN" else 252


def extract_clean_price_series(df: pd.DataFrame, asset: str) -> pd.DataFrame:
    out = df.copy()
    out.columns = out.columns.str.strip()
    out["Date"] = pd.to_datetime(out["Date"], errors="coerce")

    if asset.upper() == "MAYBANK":
        adj_cols = [c for c in out.columns if c.startswith("Adj Close")]
        price_col = adj_cols[0] if adj_cols else ("Price" if "Price" in out.columns else out.columns[-1])
    else:
        price_col = "Price" if "Price" in out.columns else out.columns[-1]

    if out[price_col].dtype == object:
        out["Price"] = pd.to_numeric(
            out[price_col].astype(str).str.replace(",", "", regex=False).str.strip(),
            errors="coerce",
        )
    else:
        out["Price"] = pd.to_numeric(out[price_col], errors="coerce")

    out = (
        out[["Date", "Price"]]
        .dropna(subset=["Date", "Price"])
        .loc[lambda d: d["Price"] > 0]
        .sort_values("Date")
        .drop_duplicates(subset=["Date"], keep="last")
        .reset_index(drop=True)
    )
    return out


@st.cache_data(show_spinner=False)
def load_datasets():
    loaded = {}
    for asset, filename in FILES.items():
        if os.path.exists(filename):
            raw = pd.read_csv(filename)
            loaded[asset] = extract_clean_price_series(raw, asset)
    return loaded


def compute_rsi(series: pd.Series, window: int = 14) -> pd.Series:
    delta = series.diff()
    gain = delta.clip(lower=0)
    loss = -delta.clip(upper=0)
    avg_gain = gain.ewm(alpha=1.0 / window, min_periods=window, adjust=False).mean()
    avg_loss = loss.ewm(alpha=1.0 / window, min_periods=window, adjust=False).mean()
    rs = avg_gain / avg_loss.replace(0, np.nan)
    rsi = 100.0 - (100.0 / (1.0 + rs))
    return rsi.fillna(50.0)


def add_indicators(
    df: pd.DataFrame,
    fast_ma: int = 50,
    slow_ma: int = 200,
    rsi_window: int = 14,
) -> pd.DataFrame:
    out = df.copy()
    out["MA_FAST"] = out["Price"].rolling(fast_ma).mean()
    out["MA_SLOW"] = out["Price"].rolling(slow_ma).mean()
    out["MA50"] = out["Price"].rolling(50).mean()
    out["MA200"] = out["Price"].rolling(200).mean()
    out["RSI"] = compute_rsi(out["Price"], window=rsi_window)
    return out


def human_strategy(df: pd.DataFrame, fast_ma: int = 50, slow_ma: int = 200) -> pd.DataFrame:
    out = add_indicators(df, fast_ma=fast_ma, slow_ma=slow_ma)
    out["Signal"] = (out["MA_FAST"] > out["MA_SLOW"]).astype(int)
    return out


def ai_strategy(
    df: pd.DataFrame,
    rsi_window: int = 14,
    low_th: float = 30.0,
    high_th: float = 70.0,
) -> pd.DataFrame:
    out = add_indicators(df, rsi_window=rsi_window)
    state = 0
    signals = []
    for r in out["RSI"]:
        if state == 0 and r < low_th:
            state = 1
        elif state == 1 and r > high_th:
            state = 0
        signals.append(state)
    out["Signal"] = pd.Series(signals, index=out.index).astype(int)
    return out


def benchmark_strategy(df: pd.DataFrame) -> pd.DataFrame:
    out = df.copy()
    out["Signal"] = 1
    return out


def split_data(df: pd.DataFrame):
    indexed = df.copy()
    indexed["Date"] = pd.to_datetime(indexed["Date"])
    indexed = indexed.sort_values("Date").drop_duplicates(subset=["Date"]).set_index("Date")
    train = indexed.loc["2016-01-01":"2024-12-31"]
    validation = indexed.loc["2025-01-01":"2025-12-31"]
    forward = indexed.loc["2026-01-01":"2026-09-30"]
    return train, validation, forward, indexed


def get_period_slice(df: pd.DataFrame, period_name: str) -> pd.DataFrame:
    train, validation, forward, full = split_data(df)
    return {
        "Training": train,
        "Validation": validation,
        "Forward Test": forward,
        "Full History": full,
    }.get(period_name, full)


def run_backtest_on_slice(
    sliced_df: pd.DataFrame,
    strategy_type: str,
    cost_rate: float = TRANSACTION_COST,
    init_capital: float = INITIAL_CAPITAL,
) -> pd.DataFrame:
    out = sliced_df.copy()
    if len(out) == 0:
        out["Return"] = pd.Series(dtype=float)
        out["Position"] = pd.Series(dtype=int)
        out["Strategy_Return"] = pd.Series(dtype=float)
        out["Portfolio"] = pd.Series(dtype=float)
        out["Entry"] = pd.Series(dtype=int)
        return out

    if strategy_type == "Benchmark":
        ret = out["Price"].pct_change().fillna(0.0)
        ret.iloc[0] = -cost_rate
        out["Return"] = out["Price"].pct_change()
        out["Position"] = 1
        out["Strategy_Return"] = ret
        out["Portfolio"] = init_capital * (1.0 + ret).cumprod()
        out["Entry"] = 0
        out.iloc[0, out.columns.get_loc("Entry")] = 1
        return out

    pos = out["Signal"].shift(EXECUTION_LAG).fillna(0).astype(int)
    prev_pos = pos.shift(1).fillna(0).astype(int)
    asset_ret = out["Price"].pct_change().fillna(0.0)
    turnover = (pos - prev_pos).abs()
    strat_ret = prev_pos * asset_ret - turnover * cost_rate

    out["Return"] = out["Price"].pct_change()
    out["Position"] = pos
    out["Strategy_Return"] = strat_ret
    out["Portfolio"] = init_capital * (1.0 + strat_ret).cumprod()
    out["Entry"] = ((pos == 1) & (prev_pos == 0)).astype(int)
    return out


def run_period(
    df: pd.DataFrame,
    strategy_type: str,
    period_name: str,
    cost_rate: float = TRANSACTION_COST,
    fast_ma: int = 50,
    slow_ma: int = 200,
    rsi_window: int = 14,
) -> pd.DataFrame:
    if strategy_type == "Human":
        full_sig = human_strategy(df, fast_ma=fast_ma, slow_ma=slow_ma)
    elif strategy_type == "AI":
        full_sig = ai_strategy(df, rsi_window=rsi_window)
    else:
        full_sig = benchmark_strategy(df)

    sliced = get_period_slice(full_sig, period_name)
    return run_backtest_on_slice(sliced, strategy_type=strategy_type, cost_rate=cost_rate)


def performance_metrics(df: pd.DataFrame, asset: str = "FBMKLCI", is_benchmark: bool = False):
    portfolio = df["Portfolio"].dropna()
    if len(portfolio) < 2:
        return {
            "Return %": np.nan,
            "Annual Return %": np.nan,
            "Sharpe": np.nan,
            "Max DD %": np.nan,
            "Trades": 0,
            "Win Rate %": np.nan,
        }

    ann_factor = get_annual_factor(asset)
    total_return = (portfolio.iloc[-1] / portfolio.iloc[0]) - 1.0
    days = max((portfolio.index[-1] - portfolio.index[0]).days, 1)
    years = max(days / 365.25, 1.0 / ann_factor)
    annual_return = (1.0 + total_return) ** (1.0 / years) - 1.0

    daily = portfolio.pct_change().fillna(0.0)
    annual_volatility = daily.std(ddof=1) * np.sqrt(ann_factor)
    rf_daily = (1.0 + RISK_FREE_RATE) ** (1.0 / ann_factor) - 1.0
    excess_ret = daily - rf_daily
    if pd.isna(annual_volatility) or annual_volatility <= 0:
        sharpe = 0.0
    else:
        sharpe = (excess_ret.mean() / daily.std(ddof=1)) * np.sqrt(ann_factor)
    sharpe = max(min(float(sharpe), 5.0), -5.0)

    rolling_peak = portfolio.cummax()
    drawdown = (portfolio / rolling_peak) - 1.0
    max_drawdown = drawdown.min()

    if is_benchmark:
        n_trades = 1
        win_rate = np.nan
    else:
        pos = df["Position"].fillna(0).astype(int)
        eq = portfolio.values
        in_trade = False
        entry_eq = None
        trade_returns = []
        for i in range(len(pos)):
            if not in_trade and pos.iloc[i] == 1:
                in_trade = True
                entry_eq = eq[i]
            elif in_trade and pos.iloc[i] == 0:
                in_trade = False
                trade_returns.append((eq[i] / entry_eq) - 1.0)
        if in_trade and entry_eq is not None:
            trade_returns.append((eq[-1] / entry_eq) - 1.0)

        n_trades = len(trade_returns)
        win_rate = ((sum(1 for r in trade_returns if r > 0) / n_trades) * 100.0) if n_trades > 0 else 0.0

    return {
        "Return %": round(float(total_return) * 100, 2),
        "Annual Return %": round(float(annual_return) * 100, 2),
        "Sharpe": round(float(sharpe), 2),
        "Max DD %": round(float(max_drawdown) * 100, 2),
        "Trades": int(n_trades),
        "Win Rate %": np.nan if pd.isna(win_rate) else round(float(win_rate), 1),
    }


@st.cache_data(show_spinner=False)
def compute_all_results(_datasets):
    rows = []
    for asset, df in _datasets.items():
        for s_name in ["Benchmark", "Human", "AI"]:
            for p_name in ["Training", "Validation", "Forward Test"]:
                res = run_period(df, s_name, p_name)
                m = performance_metrics(res, asset=asset, is_benchmark=(s_name == "Benchmark"))
                m["Asset"] = asset
                m["Strategy"] = s_name
                m["Period"] = p_name
                rows.append(m)
    return pd.DataFrame(rows)


@st.cache_data(show_spinner=False)
def compute_sensitivity(_datasets, selected_assets):
    rows = []
    for asset in selected_assets:
        df = _datasets[asset]
        for variant, f_ma, s_ma in [
            ("MA 40/160 (-20%)", 40, 160),
            ("MA 50/200 (Base)", 50, 200),
            ("MA 60/240 (+20%)", 60, 240),
        ]:
            for p_name in ["Training", "Forward Test"]:
                res = run_period(df, "Human", p_name, fast_ma=f_ma, slow_ma=s_ma)
                m = performance_metrics(res, asset=asset, is_benchmark=False)
                rows.append({
                    "Asset": asset,
                    "Strategy": "Human",
                    "Variant": variant,
                    "Period": p_name,
                    "Return %": m["Return %"],
                    "Annual Return %": m["Annual Return %"],
                    "Max DD %": m["Max DD %"],
                    "Sharpe": m["Sharpe"],
                    "Trades": m["Trades"],
                })

        for variant, r_win in [
            ("RSI 11 (-20%)", 11),
            ("RSI 14 (Base)", 14),
            ("RSI 17 (+20%)", 17),
        ]:
            for p_name in ["Training", "Forward Test"]:
                res = run_period(df, "AI", p_name, rsi_window=r_win)
                m = performance_metrics(res, asset=asset, is_benchmark=False)
                rows.append({
                    "Asset": asset,
                    "Strategy": "AI",
                    "Variant": variant,
                    "Period": p_name,
                    "Return %": m["Return %"],
                    "Annual Return %": m["Annual Return %"],
                    "Max DD %": m["Max DD %"],
                    "Sharpe": m["Sharpe"],
                    "Trades": m["Trades"],
                })
    return pd.DataFrame(rows)


@st.cache_data(show_spinner=False)
def build_portfolio_schemes(datasets, selected_assets, period_name, best_strategy_lookup):
    strat_returns = {}
    train_vols = {}
    tv_scores = {}

    for asset in selected_assets:
        chosen_strat = best_strategy_lookup.get(asset, "Human")
        ann_factor = get_annual_factor(asset)

        bt_period = run_period(datasets[asset], chosen_strat, period_name)
        strat_returns[asset] = bt_period["Strategy_Return"].fillna(0.0)

        bt_train = run_period(datasets[asset], chosen_strat, "Training")["Strategy_Return"].dropna()
        vol_t = bt_train.std(ddof=1) * np.sqrt(ann_factor)
        train_vols[asset] = (1.0 / vol_t) if (pd.notna(vol_t) and vol_t > 1e-6) else 1.0

        bt_val = run_period(datasets[asset], chosen_strat, "Validation")["Strategy_Return"].dropna()
        tv_ret = pd.concat([bt_train, bt_val])
        tv_ann_ret = tv_ret.mean() * ann_factor
        tv_ann_vol = tv_ret.std(ddof=1) * np.sqrt(ann_factor)
        score = (tv_ann_ret / tv_ann_vol) if (pd.notna(tv_ann_vol) and tv_ann_vol > 1e-6) else 0.0
        tv_scores[asset] = max(float(score), 0.05)

    ret_df = pd.DataFrame(strat_returns).sort_index().fillna(0.0)
    n = len(selected_assets)

    w_equal = pd.Series({a: 1.0 / n for a in selected_assets})

    s_inv = pd.Series(train_vols)
    w_inv_vol = s_inv / s_inv.sum()

    s_score = pd.Series(tv_scores)
    w_ai = (s_score / s_score.sum()).values.copy()
    for _ in range(5):
        w_ai = np.clip(w_ai, 0.05, 0.30)
        w_ai = w_ai / w_ai.sum()
    w_ai = pd.Series(w_ai, index=selected_assets)

    weights_df = pd.DataFrame({
        "Asset": selected_assets,
        "Best Strategy": [best_strategy_lookup.get(a, "Human") for a in selected_assets],
        "Equal Weight (%)": (w_equal * 100).round(2).values,
        "Inverse-Volatility Weight (%)": (w_inv_vol * 100).round(2).values,
        "AI Risk-Adjusted Cap Weight (%)": (w_ai * 100).round(2).values,
    })

    curves = {}
    summary_rows = []
    for scheme_name, w_vec in [
        ("Equal Weight", w_equal),
        ("Inverse-Volatility Weight", w_inv_vol),
        ("AI Risk-Adjusted Cap Weight", w_ai),
    ]:
        p_ret = ret_df.mul(w_vec, axis=1).sum(axis=1)
        curve = INITIAL_CAPITAL * (1.0 + p_ret).cumprod()
        curves[scheme_name] = curve

        if len(curve) >= 2:
            tot_ret = (curve.iloc[-1] / curve.iloc[0]) - 1.0
            days = max((curve.index[-1] - curve.index[0]).days, 1)
            years = max(days / 365.25, 1.0 / 252.0)
            ann_ret = (1.0 + tot_ret) ** (1.0 / years) - 1.0
            ann_vol = p_ret.std(ddof=1) * np.sqrt(252.0)
            rf_daily = (1.0 + RISK_FREE_RATE) ** (1.0 / 252.0) - 1.0
            excess_daily = p_ret - rf_daily
            sharpe = (excess_daily.mean() / p_ret.std(ddof=1)) * np.sqrt(252.0) if p_ret.std(ddof=1) > 1e-9 else 0.0
            peak = curve.cummax()
            dd = (curve / peak) - 1.0
            max_dd = dd.min()
        else:
            tot_ret = ann_ret = ann_vol = sharpe = max_dd = np.nan

        summary_rows.append({
            "Weighting Scheme": scheme_name,
            "Period": period_name,
            "Total Return %": round(float(tot_ret) * 100, 2),
            "Annualised Return %": round(float(ann_ret) * 100, 2),
            "Annualised Volatility %": round(float(ann_vol) * 100, 2),
            "Max Drawdown %": round(float(max_dd) * 100, 2),
            "Sharpe Ratio": round(float(sharpe), 2),
        })

    return weights_df, pd.DataFrame(summary_rows), curves, ret_df


# ==========================================================
# STREAMLIT UI & SIDEBAR CONTROLS
# ==========================================================
st.title("STQA3013 Interactive Investment & Strategy Monitoring Dashboard")
st.caption(
    f"Initial Capital: RM {INITIAL_CAPITAL:,.0f} | Risk-Free Rate: {RISK_FREE_RATE*100:.1f}% | "
    f"Transaction Cost: {TRANSACTION_COST*100:.2f}% (Next-Day Execution)"
)

datasets = load_datasets()
if not datasets:
    st.error("No CSV files found in the repository root. Please check your uploaded CSV files.")
    st.stop()

st.sidebar.header("Dashboard Controls")
group_id = st.sidebar.text_input("Group ID (for CSV export)", value="G01")

period_choice = st.sidebar.selectbox(
    "1. Evaluation Period",
    options=["Forward Test", "Validation", "Training", "Full History"],
    index=0,
)
asset_choice = st.sidebar.selectbox(
    "2. Single-Asset View",
    options=list(datasets.keys()),
    index=0,
)
strategy_choice = st.sidebar.selectbox(
    "3. Trading Strategy",
    options=["Human", "AI", "Benchmark"],
    format_func=lambda x: {
        "Human": "Human (MA 50/200 Crossover)",
        "AI": "AI (RSI 14 Mean Reversion <30 / >70)",
        "Benchmark": "Benchmark (Buy & Hold)",
    }[x],
    index=0,
)
dd_limit = st.sidebar.slider(
    "4. Max Drawdown Risk Alert Limit (%)",
    min_value=5.0,
    max_value=50.0,
    value=15.0,
    step=1.0,
    help="Flags a risk alert if maximum drawdown breaches this negative threshold (e.g., 15% = -15.0% drawdown).",
)
graph_choices = st.sidebar.multiselect(
    "5. Optional Charts & Analyses to Display",
    options=[
        "Price & Trading Signals",
        "Cumulative Growth Comparison",
        "Drawdown Curve",
        "Forward-Test vs. Backtest Tracker",
        "3-Scheme Portfolio Comparison",
        "Parameter Sensitivity (±20%)",
        "Multi-Asset Price Trends",
        "Daily Return Distribution",
        "Cumulative Return Comparison (All Assets)",
        "Asset Correlation Heatmap",
    ],
    default=[
        "Price & Trading Signals",
        "Cumulative Growth Comparison",
        "Drawdown Curve",
        "Forward-Test vs. Backtest Tracker",
        "3-Scheme Portfolio Comparison",
        "Parameter Sensitivity (±20%)",
    ],
)
selected_portfolio_assets = st.sidebar.multiselect(
    "6. Assets Included in Portfolio & Multi-Asset Views",
    options=list(datasets.keys()),
    default=list(datasets.keys()),
)

strategy_label_map = {
    "Human": "MA 50/200 Crossover",
    "AI": "RSI 14 Mean Reversion",
    "Benchmark": "Buy and Hold",
}

results_df = compute_all_results(datasets)

# Select best strategy per asset strictly from Training + Validation average Sharpe (no forward peek)
tv_best = (
    results_df[
        (results_df["Strategy"].isin(["Human", "AI"]))
        & (results_df["Period"].isin(["Training", "Validation"]))
    ]
    .groupby(["Asset", "Strategy"], as_index=False)["Sharpe"]
    .mean()
    .sort_values("Sharpe", ascending=False)
    .groupby("Asset")
    .first()
)
best_strategy_per_asset = tv_best["Strategy"].to_dict()

# ==========================================================
# SINGLE-ASSET KPI CARDS & RISK ALERT BANNER
# ==========================================================
bt_df = run_period(datasets[asset_choice], strategy_choice, period_choice)
metrics = performance_metrics(bt_df, asset=asset_choice, is_benchmark=(strategy_choice == "Benchmark"))

st.subheader(f"{asset_choice} — {strategy_choice} Strategy ({period_choice})")

max_dd_val = metrics["Max DD %"]
if pd.notna(max_dd_val) and max_dd_val < -dd_limit:
    st.error(
        f"🚨 RISK ALERT: {asset_choice} ({strategy_choice}, {period_choice}) Maximum Drawdown is "
        f"{max_dd_val:.2f}%, breaching the -{dd_limit:.1f}% risk limit!"
    )
elif pd.notna(max_dd_val):
    st.success(
        f"✅ WITHIN RISK LIMIT: {asset_choice} ({strategy_choice}, {period_choice}) Maximum Drawdown is "
        f"{max_dd_val:.2f}% (limit: -{dd_limit:.1f}%)."
    )

c1, c2, c3, c4, c5, c6 = st.columns(6)
end_val = bt_df["Portfolio"].dropna().iloc[-1] if len(bt_df["Portfolio"].dropna()) else np.nan
c1.metric("Ending Value", f"RM {end_val:,.2f}" if pd.notna(end_val) else "N/A")
c2.metric("Total Return", f"{metrics['Return %']}%")
c3.metric("Annualised Return", f"{metrics['Annual Return %']}%")
c4.metric("Max Drawdown", f"{metrics['Max DD %']}%")
c5.metric("Sharpe Ratio", f"{metrics['Sharpe']}")
win_rate_display = "N/A" if pd.isna(metrics["Win Rate %"]) else f"{metrics['Win Rate %']}%"
c6.metric("Trades | Win Rate", f"{metrics['Trades']} | {win_rate_display}")

# ==========================================================
# OPTIONAL CHARTS & SENSITIVITY
# ==========================================================
if "Price & Trading Signals" in graph_choices:
    st.markdown(f"### Price & Trading Signals ({asset_choice} — {period_choice})")
    buy = (bt_df["Position"] == 1) & (bt_df["Position"].shift(1).fillna(0) == 0)
    sell = (bt_df["Position"] == 0) & (bt_df["Position"].shift(1).fillna(0) == 1)
    fig, ax = plt.subplots(figsize=(14, 5))
    ax.plot(bt_df.index, bt_df["Price"], label="Price", color="black", linewidth=1.2)
    if strategy_choice == "Human":
        ax.plot(bt_df.index, bt_df["MA50"], "--", label="MA50", color="royalblue", alpha=0.85)
        ax.plot(bt_df.index, bt_df["MA200"], "--", label="MA200", color="darkorange", alpha=0.85)
    ax.scatter(bt_df.index[buy], bt_df["Price"][buy], marker="^", color="green", s=90, label="BUY", zorder=5)
    ax.scatter(bt_df.index[sell], bt_df["Price"][sell], marker="v", color="red", s=90, label="SELL", zorder=5)
    ax.set_title(f"{asset_choice} ({period_choice}): Price and {strategy_choice} Trading Signals")
    ax.grid(True, alpha=0.3)
    ax.legend()
    st.pyplot(fig, clear_figure=True)

if "Cumulative Growth Comparison" in graph_choices:
    st.markdown(f"### Equity Curve vs. Buy-and-Hold ({asset_choice} — {period_choice})")
    strategy_growth = bt_df["Portfolio"]
    bm_df = run_period(datasets[asset_choice], "Benchmark", period_choice)
    benchmark_growth = bm_df["Portfolio"]
    fig, ax = plt.subplots(figsize=(14, 5))
    ax.plot(strategy_growth.index, strategy_growth, label=f"{strategy_choice} Strategy (RM)", linewidth=2)
    ax.plot(benchmark_growth.index, benchmark_growth, "--", label="Buy & Hold Benchmark (RM)", linewidth=1.5)
    ax.set_title(f"{asset_choice} ({period_choice}): Equity Curve Comparison (Start = RM {INITIAL_CAPITAL:,.0f})")
    ax.set_ylabel("Portfolio Value (RM)")
    ax.grid(True, alpha=0.3)
    ax.legend()
    st.pyplot(fig, clear_figure=True)

if "Drawdown Curve" in graph_choices:
    st.markdown(f"### Drawdown Chart ({asset_choice} — {period_choice})")
    growth = bt_df["Portfolio"].dropna()
    rolling_max = growth.cummax()
    drawdown = (growth / rolling_max) - 1.0
    fig, ax = plt.subplots(figsize=(14, 4.5))
    ax.fill_between(drawdown.index, drawdown * 100, 0, color="red", alpha=0.3)
    ax.plot(drawdown.index, drawdown * 100, color="darkred", label="Drawdown (%)")
    ax.axhline(-dd_limit, color="black", linestyle="--", linewidth=1.2, label=f"Risk Alert Limit (-{dd_limit:.1f}%)")
    ax.set_title(f"{asset_choice} ({period_choice}): {strategy_choice} Drawdown Curve")
    ax.set_ylabel("Drawdown (%)")
    ax.set_xlabel("Date")
    ax.grid(True, alpha=0.3)
    ax.legend()
    st.pyplot(fig, clear_figure=True)

if "Forward-Test vs. Backtest Tracker" in graph_choices:
    st.markdown(f"### Forward-Test Tracker (1 Jan – 30 Sep 2026) vs. Backtest ({asset_choice} — {strategy_choice})")
    tracker_df = results_df[
        (results_df["Asset"] == asset_choice) & (results_df["Strategy"] == strategy_choice)
    ][["Period", "Return %", "Annual Return %", "Max DD %", "Sharpe", "Trades", "Win Rate %"]]
    t_col1, t_col2 = st.columns([1.1, 1.3])
    with t_col1:
        st.dataframe(tracker_df, use_container_width=True, hide_index=True)
    with t_col2:
        fig, ax = plt.subplots(figsize=(8, 4))
        x = np.arange(len(tracker_df))
        width = 0.35
        ax.bar(x - width / 2, tracker_df["Annual Return %"], width, label="Annualised Return (%)", color="steelblue")
        ax.bar(x + width / 2, tracker_df["Max DD %"], width, label="Max Drawdown (%)", color="indianred")
        ax.set_xticks(x)
        ax.set_xticklabels(tracker_df["Period"])
        ax.axhline(0, color="black", linewidth=0.8)
        ax.set_title(f"{asset_choice} ({strategy_choice}): Backtest vs. Forward Test 2026")
        ax.grid(True, axis="y", alpha=0.3)
        ax.legend()
        st.pyplot(fig, clear_figure=True)

if "3-Scheme Portfolio Comparison" in graph_choices and len(selected_portfolio_assets) >= 2:
    st.markdown(f"### Multi-Asset Portfolio Comparison ({period_choice})")
    st.caption(
        "Combines each asset's Training+Validation best strategy under three weighting schemes: "
        "(1) Equal Weight (1/N), (2) Inverse-Volatility Weight (1/σ from Training), and "
        "(3) AI Risk-Adjusted Cap Weight (5% floor, 30% cap)."
    )
    weights_df, port_summary_df, port_curves, port_ret_df = build_portfolio_schemes(
        datasets, selected_portfolio_assets, period_choice, best_strategy_per_asset
    )
    p_col1, p_col2 = st.columns([1, 1.3])
    with p_col1:
        st.markdown("**Asset Allocation Weights (%)**")
        st.dataframe(weights_df, use_container_width=True, hide_index=True)
    with p_col2:
        st.markdown("**Portfolio Performance Across Weighting Schemes**")
        st.dataframe(port_summary_df, use_container_width=True, hide_index=True)

    fig, ax = plt.subplots(figsize=(14, 5))
    for scheme_name, curve in port_curves.items():
        ax.plot(curve.index, curve, linewidth=2, label=scheme_name)
    ax.set_title(f"Portfolio Equity Curves Across 3 Weighting Schemes ({period_choice})")
    ax.set_ylabel("Portfolio Value (RM)")
    ax.grid(True, alpha=0.3)
    ax.legend()
    st.pyplot(fig, clear_figure=True)

    if period_choice in ["Training", "Validation", "Forward Test"]:
        st.markdown(f"**Daily Return Correlation Matrix ({period_choice})**")
        corr_p = port_ret_df.corr().round(2)
        st.dataframe(corr_p, use_container_width=True)

if "Parameter Sensitivity (±20%)" in graph_choices and selected_portfolio_assets:
    st.markdown("### Parameter Sensitivity Analysis (±20% Window Shifts)")
    sens_df = compute_sensitivity(datasets, selected_portfolio_assets)
    st.dataframe(sens_df, use_container_width=True, hide_index=True)

if "Multi-Asset Price Trends" in graph_choices and selected_portfolio_assets:
    st.markdown(f"### Multi-Asset Price Trends ({period_choice})")
    n = len(selected_portfolio_assets)
    rows = int(np.ceil(n / 2))
    fig, axes = plt.subplots(rows, 2, figsize=(16, 4 * rows))
    axes = np.array(axes).flatten()
    for ax, asset in zip(axes, selected_portfolio_assets):
        sub = get_period_slice(datasets[asset], period_choice)
        ax.plot(sub.index, sub["Price"], color="royalblue", linewidth=1.2)
        ax.set_title(f"{asset} Price Trend ({period_choice})")
        ax.grid(True, alpha=0.3)
    for i in range(n, len(axes)):
        axes[i].set_visible(False)
    plt.tight_layout()
    st.pyplot(fig, clear_figure=True)

if "Daily Return Distribution" in graph_choices and selected_portfolio_assets:
    st.markdown(f"### Daily Return Distribution ({period_choice})")
    n = len(selected_portfolio_assets)
    rows = int(np.ceil(n / 2))
    fig, axes = plt.subplots(rows, 2, figsize=(16, 4 * rows))
    axes = np.array(axes).flatten()
    for ax, asset in zip(axes, selected_portfolio_assets):
        sub = get_period_slice(datasets[asset], period_choice)
        rets = sub["Price"].pct_change().dropna()
        sns.histplot(rets, bins=40, kde=True, ax=ax, color="skyblue")
        ax.set_title(f"{asset} Daily Return Distribution ({period_choice})")
    for i in range(n, len(axes)):
        axes[i].set_visible(False)
    plt.tight_layout()
    st.pyplot(fig, clear_figure=True)

if "Cumulative Return Comparison (All Assets)" in graph_choices and selected_portfolio_assets:
    st.markdown(f"### Cumulative Return Comparison Across Selected Assets ({period_choice})")
    fig, ax = plt.subplots(figsize=(14, 6))
    for asset in selected_portfolio_assets:
        sub = get_period_slice(datasets[asset], period_choice)
        if len(sub) > 0:
            norm = sub["Price"] / sub["Price"].iloc[0]
            ax.plot(norm.index, norm, label=asset)
    ax.set_title(f"Cumulative Return Comparison ({period_choice})")
    ax.set_ylabel("Growth (Base = 1)")
    ax.grid(True, alpha=0.3)
    ax.legend()
    st.pyplot(fig, clear_figure=True)

if "Asset Correlation Heatmap" in graph_choices and len(selected_portfolio_assets) >= 2:
    st.markdown(f"### Correlation Heatmap of Asset Returns ({period_choice})")
    returns = pd.DataFrame()
    for asset in selected_portfolio_assets:
        sub = get_period_slice(datasets[asset], period_choice)
        returns[asset] = sub["Price"].pct_change()
    corr_matrix = returns.corr()

    fig, ax = plt.subplots(figsize=(10, 8))
    sns.heatmap(
        corr_matrix,
        annot=True,
        cmap="RdYlGn",
        center=0,
        linewidths=0.5,
        fmt=".2f",
        ax=ax,
    )
    ax.set_title(f"Correlation Heatmap of Asset Returns ({period_choice})")
    plt.tight_layout()
    st.pyplot(fig, clear_figure=True)

# ==========================================================
# PERIOD COMPARISON SUMMARY
# ==========================================================
st.markdown("---")
st.subheader("Period Comparison Summary (Training vs. Validation vs. Forward Test)")
period_order = ["Training", "Validation", "Forward Test"]
period_comp_df = results_df.copy()
period_comp_df["Period"] = pd.Categorical(period_comp_df["Period"], categories=period_order, ordered=True)
consistency_df = pd.pivot_table(
    period_comp_df,
    values=["Return %", "Annual Return %", "Sharpe", "Max DD %", "Trades", "Win Rate %"],
    index=["Asset", "Strategy"],
    columns="Period",
    observed=False,
)
consistency_df.columns = [f"{metric} ({period})" for metric, period in consistency_df.columns]
consistency_df = consistency_df.reset_index()
st.dataframe(consistency_df, use_container_width=True, hide_index=True)

# ==========================================================
# FULL METRICS TABLE & CLASS SUBMISSION CSV DOWNLOAD
# ==========================================================
st.markdown("---")
st.subheader(f"Performance Metrics Table ({period_choice})")
if period_choice in ["Training", "Validation", "Forward Test"]:
    filtered_summary = results_df[results_df["Period"] == period_choice][
        ["Asset", "Strategy", "Return %", "Annual Return %", "Max DD %", "Sharpe", "Trades", "Win Rate %"]
    ]
    st.dataframe(filtered_summary, use_container_width=True, hide_index=True)
else:
    st.dataframe(
        results_df[["Asset", "Period", "Strategy", "Return %", "Annual Return %", "Max DD %", "Sharpe", "Trades", "Win Rate %"]],
        use_container_width=True,
        hide_index=True,
    )

submission_rows = []
clean_gid = (group_id or "G01").strip()
for _, row in results_df.iterrows():
    s_type = row["Strategy"].lower()
    submission_rows.append({
        "group_id": clean_gid,
        "asset": row["Asset"],
        "strategy_type": s_type,
        "strategy_name": strategy_label_map[row["Strategy"]],
        "period": PERIOD_CSV_MAP[row["Period"]],
        "total_return_pct": row["Return %"],
        "annualised_return_pct": row["Annual Return %"],
        "max_drawdown_pct": row["Max DD %"],
        "sharpe": row["Sharpe"],
        "trades": row["Trades"],
        "win_rate_pct": "" if s_type == "benchmark" or pd.isna(row["Win Rate %"]) else row["Win