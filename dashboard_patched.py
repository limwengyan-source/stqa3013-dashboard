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
INITIAL_CAPITAL = 10000
RISK_FREE_RATE = 0.03
TRANSACTION_COST = 0.002
files = {
    "FBMKLCI": "FBMKLCI.csv",
    "GOLD": "GOLD.csv",
    "BITCOIN": "BITCOIN.csv",
    "ABF": "ABF.csv",
    "MAYBANK": "MAYBANK.csv",
    "TENAGA": "TENAGA.csv",
    "FCPO": "FCPO.csv",
}
# ==========================================================
# DATA LOADING & CLEANING
# ==========================================================
@st.cache_data
def load_datasets():
    loaded = {}
    for asset, filename in files.items():
        if not os.path.exists(filename):
            continue
        df = pd.read_csv(filename)
        df.columns = df.columns.str.strip()
        df["Date"] = pd.to_datetime(df["Date"], errors="coerce")
        df["Price"] = (
            df["Price"]
            .astype(str)
            .str.replace(",", "", regex=False)
            .str.strip()
        )
        df["Price"] = pd.to_numeric(df["Price"], errors="coerce")
        df = df.sort_values("Date").dropna(subset=["Date", "Price"])
        if asset == "BITCOIN":  # invalid tick: close 64,483 on 2018-03-15 vs ~32,000 on neighbouring days
            df = df[df["Date"] != pd.Timestamp("2018-03-15")]
        loaded[asset] = df
    return loaded
def add_indicators(df):
    df = df.copy()
    df["MA50"] = df["Price"].rolling(50).mean()
    df["MA200"] = df["Price"].rolling(200).mean()
    ema12 = df["Price"].ewm(span=12, adjust=False).mean()
    ema26 = df["Price"].ewm(span=26, adjust=False).mean()
    df["MACD"] = ema12 - ema26
    delta = df["Price"].diff()
    gain = delta.clip(lower=0)
    loss = -delta.clip(upper=0)
    rs = gain.rolling(14).mean() / loss.rolling(14).mean()
    df["RSI"] = 100 - 100 / (1 + rs)
    return df
def human_strategy(df):
    df = add_indicators(df)
    df["Signal"] = np.where(df["MA50"] > df["MA200"], 1, 0)
    return df
def ai_strategy(df):
    df = add_indicators(df)
    df["Signal"] = np.where((df["RSI"] < 35) & (df["MACD"] > 0), 1, 0)
    return df
def benchmark_strategy(df):
    df = df.copy()
    df["Signal"] = 1
    return df
def split_data(df):
    df = df.copy()
    df["Date"] = pd.to_datetime(df["Date"])
    df = df.sort_values("Date")
    df.set_index("Date", inplace=True)
    train = df.loc["2016-01-01":"2024-12-31"]
    validation = df.loc["2025-01-01":"2025-12-31"]
    forward = df.loc["2026-01-01":"2026-09-30"]
    return train, validation, forward, df
# Brief: "signals act on the next day's price" -> a signal seen at the close of day t is traded at the
# close of day t+1 (lag of 2 days before the position earns a return). Must match the notebook.
EXECUTION_LAG = 2
def run_backtest(df):
    df = df.copy()
    df["Return"] = df["Price"].pct_change()
    df["Position"] = df["Signal"].shift(EXECUTION_LAG).fillna(0)
    trades = df["Position"].diff().abs().fillna(0)
    cost = trades * TRANSACTION_COST
    df["Strategy_Return"] = df["Position"] * df["Return"].fillna(0) - cost
    df["Portfolio"] = INITIAL_CAPITAL * (1 + df["Strategy_Return"]).cumprod()
    prev = df["Position"].shift(1, fill_value=0)
    df["Entry"] = ((df["Position"] == 1) & (prev == 0)).astype(int)
    in_trade = (df["Position"] == 1) | (prev == 1)
    df["Trade_ID"] = df["Entry"].cumsum().where(in_trade)
    return df
PERIOD_BOUNDS = {
    "Training": ("2016-01-01", "2024-12-31"),
    "Validation": ("2025-01-01", "2025-12-31"),
    "Forward Test": ("2026-01-01", "2026-09-30"),
    "Calibration": ("2016-01-01", "2025-12-31"),  # only used to pick best strategy / set portfolio weights
    "Full History": ("2016-01-01", "2026-09-30"),
}
def run_period(df, strategy_fn, period_name):
    # FIX: signals/indicators are computed on the FULL history first, then the period is sliced,
    # so MA200 etc. are available from day 1 of validation/forward. Each period restarts at RM10,000.
    _, _, _, full = split_data(df)
    bt = run_backtest(strategy_fn(full))
    if strategy_fn is benchmark_strategy:
        bt["Position"] = 1.0                       # buy-and-hold: invested from the first day of the period
    start, end = PERIOD_BOUNDS.get(period_name, PERIOD_BOUNDS["Full History"])
    d = bt.loc[start:end].copy()
    if len(d) < 2:
        return d
    pos = d["Position"]
    trades = pos.diff().abs()
    trades.iloc[0] = pos.iloc[0]                   # entry cost if the period starts invested
    trades.iloc[-1] += pos.iloc[-1]                # exit cost: liquidate at period end
    d["Strategy_Return"] = pos * d["Return"].fillna(0) - trades * TRANSACTION_COST
    d["Portfolio"] = INITIAL_CAPITAL * (1 + d["Strategy_Return"]).cumprod()
    prev = pos.shift(1, fill_value=0)
    d["Entry"] = ((pos == 1) & (prev == 0)).astype(int)
    d["Trade_ID"] = d["Entry"].cumsum().where(pos == 1)
    return d
def performance_metrics(df, is_benchmark=False):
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

    total_return = portfolio.iloc[-1] / portfolio.iloc[0] - 1
    years = max((portfolio.index[-1] - portfolio.index[0]).days / 365.25, 1e-9)
    ppy = (len(portfolio) - 1) / years            # 252 for Bursa assets, ~365 for Bitcoin
    annual_return = (1 + total_return) ** (1 / years) - 1

    daily = portfolio.pct_change().dropna()
    annual_volatility = daily.std() * np.sqrt(ppy)
    if np.isnan(annual_volatility) or annual_volatility <= 0:
        sharpe = np.nan                            # never trades -> Sharpe undefined (not 0)
    else:
        sharpe = (daily.mean() * ppy - RISK_FREE_RATE) / annual_volatility

    rolling_peak = portfolio.cummax()
    drawdown = (portfolio - rolling_peak) / rolling_peak
    max_drawdown = drawdown.min()

    if is_benchmark or "Trade_ID" not in df:
        win_rate = np.nan
    else:
        trade_ret = (1 + df["Strategy_Return"].fillna(0)).groupby(df["Trade_ID"]).prod() - 1
        win_rate = (trade_ret > 0).mean() * 100 if len(trade_ret) else np.nan   # win rate PER TRADE

    n_trades = 1 if is_benchmark else int(df["Entry"].sum())

    return {
        "Return %": round(total_return * 100, 2),
        "Annual Return %": round(annual_return * 100, 2),
        "Sharpe": round(sharpe, 2) if pd.notna(sharpe) else np.nan,
        "Max DD %": round(max_drawdown * 100, 2),
        "Trades": n_trades,
        "Win Rate %": round(win_rate, 2) if pd.notna(win_rate) else np.nan,
    }
@st.cache_data(show_spinner=False)
def build_portfolio_schemes(datasets, selected_assets, period_name, best_strategy_lookup):
    """
    Combine best strategy per asset into one portfolio and compare 3 weighting schemes:
      1. Equal Weight (1/N)
      2. Inverse-Volatility Weight (1/sigma_i normalized; estimated from Training/Validation volatility to avoid look-ahead)
      3. AI-Suggested Risk-Adjusted Momentum Weight (Sharpe-tilted inverse-volatility weighting from Validation/Training)
    """
    strategy_map = {
        "Human": human_strategy,
        "AI": ai_strategy,
        "Benchmark": benchmark_strategy,
    }
    strat_returns = {}
    inv_vol_raw = {}
    ai_score_raw = {}
    for asset in selected_assets:
        chosen_strat = best_strategy_lookup.get(asset, "Human")
        bt_period = run_period(datasets[asset], strategy_map[chosen_strat], period_name)
        strat_returns[asset] = bt_period["Strategy_Return"].fillna(0)
        # Estimate weights from pre-forward data (Training + Validation) so forward test stays out-of-sample
        calib_name = "Calibration" if period_name == "Forward Test" else "Training"
        bt_calib = run_period(datasets[asset], strategy_map[chosen_strat], calib_name)
        calib_ret = bt_calib["Strategy_Return"].dropna()
        ann_vol = calib_ret.std() * np.sqrt(252)
        ann_ret = calib_ret.mean() * 252
        calib_sharpe = ((ann_ret - RISK_FREE_RATE) / ann_vol) if ann_vol > 1e-6 else 0.0   # (Calibration now = 2016-2025)
        inv_vol_raw[asset] = (1.0 / ann_vol) if ann_vol > 1e-6 else 1.0
        # AI-suggested logic: combine inverse volatility with positive Sharpe tilt (floor at 0.1 so all assets keep diversification exposure)
        ai_score_raw[asset] = inv_vol_raw[asset] * max(0.1, 1.0 + calib_sharpe)
    ret_df = pd.DataFrame(strat_returns).fillna(0)
    n = len(selected_assets)
    w_equal = pd.Series({a: 1.0 / n for a in selected_assets})
    s_inv = pd.Series(inv_vol_raw)
    w_inv_vol = s_inv / s_inv.sum()
    s_ai = pd.Series(ai_score_raw)
    w_ai = s_ai / s_ai.sum()
    weights_df = pd.DataFrame({
        "Asset": selected_assets,
        "Best Strategy": [best_strategy_lookup.get(a, "Human") for a in selected_assets],
        "Equal Weight (%)": (w_equal * 100).round(2).values,
        "Inverse-Volatility Weight (%)": (w_inv_vol * 100).round(2).values,
        "AI-Suggested Weight (%)": (w_ai * 100).round(2).values,
    })
    curves = {}
    summary_rows = []
    for scheme_name, w_vec in [
        ("Equal Weight", w_equal),
        ("Inverse-Volatility Weight", w_inv_vol),
        ("AI-Suggested Weight", w_ai),
    ]:
        p_ret = ret_df.mul(w_vec, axis=1).sum(axis=1)
        curve = INITIAL_CAPITAL * (1 + p_ret).cumprod()
        curves[scheme_name] = curve
        if len(curve) >= 2:
            tot_ret = curve.iloc[-1] / curve.iloc[0] - 1
            ann_ret = (1 + tot_ret) ** (365.25 / max((curve.index[-1] - curve.index[0]).days, 1)) - 1
            ann_vol = p_ret.std() * np.sqrt(252)
            sharpe = ((p_ret.mean() * 252 - RISK_FREE_RATE) / ann_vol) if ann_vol > 1e-6 else 0.0
            peak = curve.cummax()
            dd = (curve - peak) / peak
            max_dd = dd.min()
        else:
            tot_ret = ann_ret = ann_vol = sharpe = max_dd = np.nan
        summary_rows.append({
            "Weighting Scheme": scheme_name,
            "Period": period_name,
            "Total Return %": round(tot_ret * 100, 2),
            "Annualised Return %": round(ann_ret * 100, 2),
            "Annualised Volatility %": round(ann_vol * 100, 2),
            "Max Drawdown %": round(max_dd * 100, 2),
            "Sharpe Ratio": round(sharpe, 2),
        })
    return weights_df, pd.DataFrame(summary_rows), curves, ret_df
# ==========================================================
# STREAMLIT UI & SIDEBAR CONTROLS
# ==========================================================
st.title("STQA3013 Interactive Investment & Strategy Monitoring Dashboard")
st.caption(
    f"Initial Capital: RM {INITIAL_CAPITAL:,} | Risk-Free Rate: {RISK_FREE_RATE*100:.1f}% | "
    f"Transaction Cost: {TRANSACTION_COST*100:.2f}% (Next-Day Execution)"
)
datasets = load_datasets()
if not datasets:
    st.error("No CSV files found in the repository root. Please check your uploaded CSV files.")
    st.stop()
st.sidebar.header("Dashboard Controls")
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
        "Human": "Human (MA50 > MA200 Crossover)",
        "AI": "AI (RSI < 35 & MACD > 0)",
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

st.sidebar.caption(
    "Limit justification: 15% is about half the worst buy-and-hold drawdown seen in training for the equity "
    "assets (FBMKLCI about -36%, Tenaga about -51%) and a typical retail loss tolerance. Adjust to your group's stated tolerance."
)
graph_choices = st.sidebar.multiselect(
    "5. Optional Charts to Display",
    options=[
        "Price & Trading Signals",
        "Cumulative Growth Comparison",
        "Drawdown Curve",
        "Forward-Test vs. Backtest Tracker",
        "3-Scheme Portfolio Comparison",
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
    ],
)
selected_portfolio_assets = st.sidebar.multiselect(
    "6. Assets Included in Portfolio & Multi-Asset Views",
    options=list(datasets.keys()),
    default=list(datasets.keys()),
)
strategy_map = {
    "Human": human_strategy,
    "AI": ai_strategy,
    "Benchmark": benchmark_strategy,
}
strategy_label_map = {
    "Human": "MA 50/200 crossover",
    "AI": "RSI 35 & MACD > 0",
    "Benchmark": "buy and hold",
}
def get_period_slice(df, period_name):
    train, validation, forward, full = split_data(df)
    return {
        "Training": train,
        "Validation": validation,
        "Forward Test": forward,
        "Full History": full,
    }[period_name]
# ==========================================================
# PRECOMPUTE ALL ASSET-STRATEGY-PERIOD METRICS
# ==========================================================
@st.cache_data(show_spinner=False)
def compute_all_results(_datasets):
    rows = []
    for asset, df in _datasets.items():
        for s_name, s_fn in strategy_map.items():
            for p_name in ["Training", "Validation", "Forward Test"]:
                res = run_period(df, s_fn, p_name)
                m = performance_metrics(res, is_benchmark=(s_name == "Benchmark"))
                m["Asset"] = asset
                m["Strategy"] = s_name
                m["Period"] = p_name
                rows.append(m)
    return pd.DataFrame(rows)
results_df = compute_all_results(datasets)
# Best strategy per asset: Human vs AI only (benchmark is not a strategy), chosen on 2016-2025 BEFORE the forward test.
_cal = []
for _a, _df in datasets.items():
    for _s in ["Human", "AI"]:
        _m = performance_metrics(run_period(_df, strategy_map[_s], "Calibration"))
        _cal.append({"Asset": _a, "Strategy": _s, "Sharpe": _m["Sharpe"]})
_cal = pd.DataFrame(_cal)
_cal["Sharpe"] = _cal["Sharpe"].fillna(-99)        # strategy that never trades cannot be "best"
val_best = _cal.sort_values("Sharpe", ascending=False).groupby("Asset").first()
best_strategy_per_asset = val_best["Strategy"].to_dict()
# ==========================================================
# SINGLE-ASSET KPI CARDS & RISK ALERT BANNER
# ==========================================================
bt_df = run_period(datasets[asset_choice], strategy_map[strategy_choice], period_choice)
metrics = performance_metrics(bt_df, is_benchmark=(strategy_choice == "Benchmark"))
st.subheader(f"{asset_choice} — {strategy_choice} Strategy ({period_choice})")
# Task D: Risk Alert Flag when Max Drawdown breaches threshold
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
c6.metric(
    "Trades | Win Rate",
    f"{metrics['Trades']} | {win_rate_display}",
)
# ==========================================================
# OPTIONAL CHARTS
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
    fig, ax = plt.subplots(figsize=(14, 5))
    for _name in ["Human", "AI", "Benchmark"]:
        _r = run_period(datasets[asset_choice], strategy_map[_name], period_choice)
        ax.plot(_r.index, _r["Portfolio"], "--" if _name == "Benchmark" else "-",
                label=f"{_name} (RM)", linewidth=2.5 if _name == strategy_choice else 1.3)
    ax.set_title(f"{asset_choice} ({period_choice}): Equity Curve Comparison (Start = RM {INITIAL_CAPITAL:,})")
    ax.set_ylabel("Portfolio Value (RM)")
    ax.grid(True, alpha=0.3)
    ax.legend()
    st.pyplot(fig, clear_figure=True)
if "Drawdown Curve" in graph_choices:
    st.markdown(f"### Drawdown Chart ({asset_choice} — {period_choice})")
    growth = (1 + bt_df["Strategy_Return"].fillna(0)).cumprod()
    rolling_max = growth.cummax()
    drawdown = (growth - rolling_max) / rolling_max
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
# Task D: Forward-Test Tracker (1 Jan - 30 Sep 2026) vs Backtest (Training & Validation)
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
# Three Portfolio Weighting Schemes
if "3-Scheme Portfolio Comparison" in graph_choices and len(selected_portfolio_assets) >= 2:
    st.markdown(f"### Multi-Asset Portfolio Comparison ({period_choice})")
    st.caption(
        "Combines each asset's Validation-selected best strategy under three weighting schemes: "
        "(1) Equal Weight, (2) Inverse-Volatility Weight (1/σ estimated pre-forward), and "
        "(3) AI-Suggested Weight (Inverse-Volatility tilted by positive pre-forward Sharpe ratio)."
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
if "Asset Correlation Heatmap" in graph_choices and len(datasets) >= 2:
    st.markdown("### Correlation Heatmap of Asset Returns")
    returns = pd.DataFrame()
    for asset, df in datasets.items():
        returns[asset] = df.set_index("Date")["Price"].pct_change()
    returns = returns.loc[PERIOD_BOUNDS[period_choice][0]:PERIOD_BOUNDS[period_choice][1]]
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
    ax.set_title("Correlation Heatmap of Asset Returns")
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
    values=[
        "Return %",
        "Annual Return %",
        "Sharpe",
        "Max DD %",
        "Trades",
        "Win Rate %",
    ],
    index=["Asset", "Strategy"],
    columns="Period",
    observed=False,
)
# Flatten MultiIndex columns cleanly so Streamlit renders and sorts smoothly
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
# Build class submission CSV (including portfolio rows) without group_id
submission_rows = []
period_csv_map = {"Training": "training", "Validation": "validation", "Forward Test": "forward"}
for _, row in results_df.iterrows():
    s_type = row["Strategy"].lower()
    submission_rows.append({
        "asset": row["Asset"],
        "strategy_type": s_type,
        "strategy_name": strategy_label_map[row["Strategy"]],
        "period": period_csv_map[row["Period"]],
        "total_return_pct": row["Return %"],
        "annualised_return_pct": row["Annual Return %"],
        "max_drawdown_pct": row["Max DD %"],
        "sharpe": row["Sharpe"],
        "trades": row["Trades"],
        "win_rate_pct": "" if s_type == "benchmark" or pd.isna(row["Win Rate %"]) else row["Win Rate %"],
    })
if len(selected_portfolio_assets) >= 2:
    for p_label, p_csv in period_csv_map.items():
        _, p_sum_df, _, _ = build_portfolio_schemes(
            datasets, selected_portfolio_assets, p_label, best_strategy_per_asset
        )
        for _, prow in p_sum_df.iterrows():
            w_name = prow["Weighting Scheme"]
            w_type = "ai" if "AI" in w_name else "human"
            submission_rows.append({
                "asset": "portfolio",
                "strategy_type": w_type,
                "strategy_name": w_name,
                "period": p_csv,
                "total_return_pct": prow["Total Return %"],
                "annualised_return_pct": prow["Annualised Return %"],
                "max_drawdown_pct": prow["Max Drawdown %"],
                "sharpe": prow["Sharpe Ratio"],
                "trades": "",
                "win_rate_pct": "",
            })
submission_df = pd.DataFrame(submission_rows)
submission_df.insert(0, "group_id", "GXX")   # <- put your group id
st.download_button(
    label="Download Class Submission Results CSV",
    data=submission_df.to_csv(index=False).encode("utf-8"),
    file_name="STQA3013_results.csv",
    mime="text/csv",
)
