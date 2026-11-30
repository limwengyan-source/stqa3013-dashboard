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

GROUP_ID = "G01"  # Update with your actual group ID before submission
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
# PART 1.3: DATA CLEANING & STANDARDIZATION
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
        df = df.sort_values("Date").dropna(subset=["Date", "Price"]).copy()
        loaded[asset] = df
    return loaded


# ==========================================================
# PART 3.1.3 - 3.4: INDICATORS & STRATEGIES
# ==========================================================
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


# ==========================================================
# PART 4.1 - 4.3: SPLIT, BACKTEST & METRICS
# ==========================================================
def split_data(df):
    df = df.copy()
    df["Date"] = pd.to_datetime(df["Date"])
    df = df.sort_values("Date")
    df.set_index("Date", inplace=True)
    train = df.loc["2016-01-01":"2024-12-31"]
    validation = df.loc["2025-01-01":"2025-12-31"]
    forward = df.loc["2026-01-01":"2026-09-30"]
    return train, validation, forward, df


def run_backtest(df):
    df = df.copy()
    df["Return"] = df["Price"].pct_change()
    df["Position"] = df["Signal"].shift(1).fillna(0)
    trades = df["Position"].diff().abs().fillna(0)
    cost = trades * TRANSACTION_COST
    df["Strategy_Return"] = df["Position"] * df["Return"] - cost
    df["Portfolio"] = INITIAL_CAPITAL * (1 + df["Strategy_Return"].fillna(0)).cumprod()
    return df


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
    annual_return = (1 + total_return) ** (252 / len(portfolio)) - 1
    daily = portfolio.pct_change().dropna()
    annual_volatility = daily.std() * np.sqrt(252)

    if np.isnan(annual_volatility) or annual_volatility < 0.05:
        sharpe = 0.0
    else:
        sharpe = (daily.mean() * 252 - RISK_FREE_RATE) / annual_volatility
    sharpe = max(min(sharpe, 5.0), -5.0)

    rolling_peak = portfolio.cummax()
    drawdown = (portfolio - rolling_peak) / rolling_peak
    max_drawdown = drawdown.min()

    if is_benchmark:
        num_trades = 1
        win_rate_val = np.nan
    else:
        entries = ((df["Position"] == 1) & (df["Position"].shift(1).fillna(0) == 0)).sum()
        num_trades = int(entries)
        wins = (daily > 0).sum()
        losses = (daily < 0).sum()
        active_days = wins + losses
        win_rate_val = round((wins / active_days) * 100, 2) if active_days > 0 else 0.0

    return {
        "Return %": round(total_return * 100, 2),
        "Annual Return %": round(annual_return * 100, 2),
        "Sharpe": round(sharpe, 2),
        "Max DD %": round(max_drawdown * 100, 2),
        "Trades": num_trades,
        "Win Rate %": win_rate_val,
    }


# ==========================================================
# STREAMLIT UI & SIDEBAR CONTROLS
# ==========================================================
st.title("STQA3013 Interactive Investment & Strategy Monitoring Dashboard")
st.caption(
    f"Group: {GROUP_ID} | Initial Capital: RM {INITIAL_CAPITAL:,} | "
    f"Risk-Free Rate: {RISK_FREE_RATE*100:.1f}% | Transaction Cost: {TRANSACTION_COST*100:.2f}%"
)

datasets = load_datasets()
if not datasets:
    st.error("No CSV files found in the current directory.")
    st.stop()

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

st.sidebar.header("Dashboard Controls")

period_choice = st.sidebar.selectbox(
    "1. Evaluation Period",
    options=["Forward", "Validation", "Training", "Full History"],
    index=0,
)

asset_choice = st.sidebar.selectbox(
    "2. Asset",
    options=list(datasets.keys()),
    index=0,
)

strategy_choice = st.sidebar.selectbox(
    "3. Strategy",
    options=["Human", "AI", "Benchmark"],
    index=0,
)

dd_limit = st.sidebar.slider(
    "4. Max Drawdown Risk Alert Limit (%)",
    min_value=5.0,
    max_value=50.0,
    value=15.0,
    step=1.0,
)

# ==========================================================
# RUN BACKTESTS (INDICATORS COMPUTED ON FULL SERIES FIRST)
# ==========================================================
all_results = []
backtest_store = {}

for asset, df in datasets.items():
    for s_name, s_fn in strategy_map.items():
        full_sig_df = s_fn(df)
        train, val, fwd, full = split_data(full_sig_df)
        slices = {
            "Training": train,
            "Validation": val,
            "Forward": fwd,
            "Full History": full,
        }
        for p_name, p_df in slices.items():
            bt = run_backtest(p_df)
            backtest_store[(asset, s_name, p_name)] = bt
            if p_name in ["Training", "Validation", "Forward"]:
                m = performance_metrics(bt, is_benchmark=(s_name == "Benchmark"))
                m["Asset"] = asset
                m["Strategy"] = s_name
                m["Period"] = p_name
                all_results.append(m)

results_df = pd.DataFrame(all_results)

# ==========================================================
# SINGLE-ASSET KPI CARDS, RISK ALERT & CHARTS
# ==========================================================
active_bt = backtest_store[(asset_choice, strategy_choice, period_choice)]
active_metrics = performance_metrics(active_bt, is_benchmark=(strategy_choice == "Benchmark"))

st.subheader(f"{asset_choice} — {strategy_choice} ({period_choice})")

max_dd_val = active_metrics["Max DD %"]
if pd.notna(max_dd_val) and max_dd_val < -dd_limit:
    st.error(
        f"🚨 RISK ALERT: {asset_choice} ({strategy_choice}, {period_choice}) Max Drawdown is "
        f"{max_dd_val:.2f}%, exceeding -{dd_limit:.1f}%."
    )
elif pd.notna(max_dd_val):
    st.success(
        f"✅ WITHIN RISK LIMIT: {asset_choice} ({strategy_choice}, {period_choice}) Max Drawdown is "
        f"{max_dd_val:.2f}% (limit: -{dd_limit:.1f}%)."
    )

c1, c2, c3, c4, c5, c6 = st.columns(6)
end_val = active_bt["Portfolio"].dropna().iloc[-1] if len(active_bt["Portfolio"].dropna()) else np.nan
c1.metric("Ending Value", f"RM {end_val:,.2f}" if pd.notna(end_val) else "N/A")
c2.metric("Total Return", f"{active_metrics['Return %']}%")
c3.metric("Annual Return", f"{active_metrics['Annual Return %']}%")
c4.metric("Max Drawdown", f"{active_metrics['Max DD %']}%")
c5.metric("Sharpe", f"{active_metrics['Sharpe']}")
win_disp = "N/A" if pd.isna(active_metrics["Win Rate %"]) else f"{active_metrics['Win Rate %']}%"
c6.metric("Trades | Win Rate", f"{active_metrics['Trades']} | {win_disp}")

# Price & Trading Signals
st.markdown("### Price & Trading Signals")
buy = (active_bt["Position"] == 1) & (active_bt["Position"].shift(1).fillna(0) == 0)
sell = (active_bt["Position"] == 0) & (active_bt["Position"].shift(1).fillna(0) == 1)
fig, ax = plt.subplots(figsize=(14, 4.5))
ax.plot(active_bt.index, active_bt["Price"], label="Price", color="black")
ax.scatter(active_bt.index[buy], active_bt["Price"][buy], marker="^", color="green", s=80, label="BUY")
ax.scatter(active_bt.index[sell], active_bt["Price"][sell], marker="v", color="red", s=80, label="SELL")
ax.set_title(f"{asset_choice} ({period_choice}): Price and Trading Signals")
ax.grid(True, alpha=0.3)
ax.legend()
st.pyplot(fig, clear_figure=True)

# Cumulative Growth vs Buy & Hold
st.markdown("### Cumulative Growth Comparison")
strat_growth = (1 + active_bt["Strategy_Return"].fillna(0)).cumprod()
bench_growth = (1 + active_bt["Return"].fillna(0)).cumprod()
fig, ax = plt.subplots(figsize=(14, 4.5))
ax.plot(strat_growth.index, strat_growth, label="Strategy")
ax.plot(bench_growth.index, bench_growth, "--", label="Buy & Hold")
ax.set_title(f"{asset_choice} ({period_choice}): Cumulative Growth Comparison")
ax.set_ylabel("Growth (Base = 1)")
ax.grid(True, alpha=0.3)
ax.legend()
st.pyplot(fig, clear_figure=True)

# Drawdown Curve
st.markdown("### Drawdown Curve")
growth = (1 + active_bt["Strategy_Return"].fillna(0)).cumprod()
rolling_max = growth.cummax()
drawdown = (growth - rolling_max) / rolling_max
fig, ax = plt.subplots(figsize=(14, 4))
ax.fill_between(drawdown.index, drawdown * 100, 0, color="red", alpha=0.3)
ax.plot(drawdown.index, drawdown * 100, color="darkred")
ax.axhline(-dd_limit, color="black", linestyle="--", label=f"Limit (-{dd_limit:.1f}%)")
ax.set_title(f"{asset_choice} ({period_choice}): Drawdown Curve")
ax.set_ylabel("Drawdown (%)")
ax.grid(True)
ax.legend()
st.pyplot(fig, clear_figure=True)

# ==========================================================
# PART 9: EQUAL-WEIGHT PORTFOLIO (FOLLOWING NOTEBOOK LOGIC)
# ==========================================================
st.markdown("---")
st.subheader("Equal-Weight Portfolio (Human Strategy Across Assets)")

port_ret_dict = {}
for asset in datasets.keys():
    full_h = human_strategy(datasets[asset])
    _, _, _, full_aligned = split_data(full_h)
    bt_h = run_backtest(full_aligned)
    if period_choice == "Training":
        port_ret_dict[asset] = bt_h.loc["2016-01-01":"2024-12-31", "Strategy_Return"]
    elif period_choice == "Validation":
        port_ret_dict[asset] = bt_h.loc["2025-01-01":"2025-12-31", "Strategy_Return"]
    elif period_choice == "Forward":
        port_ret_dict[asset] = bt_h.loc["2026-01-01":"2026-09-30", "Strategy_Return"]
    else:
        port_ret_dict[asset] = bt_h["Strategy_Return"]

portfolio_returns = pd.DataFrame(port_ret_dict).fillna(0)
equal_weight = portfolio_returns.mean(axis=1)
equal_curve = INITIAL_CAPITAL * (1 + equal_weight).cumprod()

p_ret = equal_curve.iloc[-1] / equal_curve.iloc[0] - 1
p_daily = equal_curve.pct_change().dropna()
p_vol = p_daily.std() * np.sqrt(252)
p_sharpe = ((p_daily.mean() * 252 - RISK_FREE_RATE) / p_vol) if p_vol > 0 else 0.0
p_peak = equal_curve.cummax()
p_dd = (equal_curve - p_peak) / p_peak
p_max_dd = p_dd.min()

col_p1, col_p2 = st.columns([1.3, 1])
with col_p1:
    fig, ax = plt.subplots(figsize=(12, 4.5))
    ax.plot(equal_curve.index, equal_curve, label="Equal Weight Portfolio")
    ax.set_title(f"Equal Weight Portfolio ({period_choice})")
    ax.set_ylabel("Portfolio Value (RM)")
    ax.grid(True, alpha=0.3)
    ax.legend()
    st.pyplot(fig, clear_figure=True)

with col_p2:
    p_metrics_df = pd.DataFrame({
        "Metric": ["Portfolio Return (%)", "Portfolio Sharpe Ratio", "Portfolio Max Drawdown (%)"],
        "Value": [round(p_ret * 100, 2), round(p_sharpe, 2), round(p_max_dd * 100, 2)],
    })
    st.dataframe(p_metrics_df, use_container_width=True, hide_index=True)

# ==========================================================
# PART 10: SENSITIVITY ANALYSIS (FBMKLCI FAST/SLOW MA)
# ==========================================================
if "FBMKLCI" in datasets:
    st.markdown("---")
    st.subheader("Sensitivity Analysis (FBMKLCI Moving Average Parameters)")
    sens_rows = []
    for fast, slow in [(40, 160), (50, 200), (60, 240)]:
        temp = datasets["FBMKLCI"].copy()
        temp["MA_FAST"] = temp["Price"].rolling(fast).mean()
        temp["MA_SLOW"] = temp["Price"].rolling(slow).mean()
        temp["Signal"] = np.where(temp["MA_FAST"] > temp["MA_SLOW"], 1, 0)
        _, _, _, temp_idx = split_data(temp)
        temp_bt = run_backtest(temp_idx)
        m_s = performance_metrics(temp_bt, is_benchmark=False)
        sens_rows.append({
            "Fast": fast,
            "Slow": slow,
            "Return %": m_s["Return %"],
            "Sharpe": m_s["Sharpe"],
            "Max DD %": m_s["Max DD %"],
        })
    st.dataframe(pd.DataFrame(sens_rows), use_container_width=True, hide_index=True)

# ==========================================================
# RESULTS TABLE & CLASS CSV DOWNLOAD (WITH group_id)
# ==========================================================
st.markdown("---")
st.subheader("All Results & Class Submission CSV")
st.dataframe(results_df, use_container_width=True, hide_index=True)

period_csv_map = {"Training": "training", "Validation": "validation", "Forward": "forward"}
submission_rows = []

for _, r in results_df.iterrows():
    s_type = r["Strategy"].lower()
    submission_rows.append({
        "group_id": GROUP_ID,
        "asset": r["Asset"],
        "strategy_type": s_type,
        "strategy_name": strategy_label_map[r["Strategy"]],
        "period": period_csv_map[r["Period"]],
        "total_return_pct": r["Return %"],
        "annualised_return_pct": r["Annual Return %"],
        "max_drawdown_pct": r["Max DD %"],
        "sharpe": r["Sharpe"],
        "trades": r["Trades"],
        "win_rate_pct": "" if s_type == "benchmark" or pd.isna(r["Win Rate %"]) else r["Win Rate %"],
    })

for p_label, p_csv in period_csv_map.items():
    p_dict = {}
    for asset in datasets.keys():
        full_h = human_strategy(datasets[asset])
        _, _, _, full_aligned = split_data(full_h)
        bt_h = run_backtest(full_aligned)
        if p_label == "Training":
            p_dict[asset] = bt_h.loc["2016-01-01":"2024-12-31", "Strategy_Return"]
        elif p_label == "Validation":
            p_dict[asset] = bt_h.loc["2025-01-01":"2025-12-31", "Strategy_Return"]
        else:
            p_dict[asset] = bt_h.loc["2026-01-01":"2026-09-30", "Strategy_Return"]
    ew_ret = pd.DataFrame(p_dict).fillna(0).mean(axis=1)
    ew_curve = INITIAL_CAPITAL * (1 + ew_ret).cumprod()
    tot_r = ew_curve.iloc[-1] / ew_curve.iloc[0] - 1
    ann_r = (1 + tot_r) ** (252 / len(ew_curve)) - 1
    d_ret = ew_curve.pct_change().dropna()
    vol_r = d_ret.std() * np.sqrt(252)
    sh_r = ((d_ret.mean() * 252 - RISK_FREE_RATE) / vol_r) if vol_r > 0 else 0.0
    pk_r = ew_curve.cummax()
    dd_r = ((ew_curve - pk_r) / pk_r).min()
    submission_rows.append({
        "group_id": GROUP_ID,
        "asset": "portfolio",
        "strategy_type": "human",
        "strategy_name": "equal weight",
        "period": p_csv,
        "total_return_pct": round(tot_r * 100, 2),
        "annualised_return_pct": round(ann_r * 100, 2),
        "max_drawdown_pct": round(dd_r * 100, 2),
        "sharpe": round(sh_r, 2),
        "trades": "",
        "win_rate_pct": "",
    })

submission_df = pd.DataFrame(submission_rows)
st.download_button(
    label="Download Class Submission CSV",
    data=submission_df.to_csv(index=False).encode("utf-8"),
    file_name="STQA3013_results.csv",
    mime="text/csv",
)
```[cite: 3, 4, 8, 9, 23, 27, 28, 29, 32, 35, 37, 89, 98, 105, 106]