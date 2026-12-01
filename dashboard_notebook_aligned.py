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

GROUP_ID = "G01"  # Replace with your actual group ID before final submission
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
# PART 1: DATA LOADING & CLEANING (EXACT NOTEBOOK LOGIC)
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
        df = df.sort_values("Date")
        df = df.dropna(subset=["Price"]).copy()
        loaded[asset] = df
    return loaded


# ==========================================================
# PART 3: TECHNICAL INDICATORS & STRATEGIES (EXACT NOTEBOOK LOGIC)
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
# PART 4: DATA SPLIT, BACKTEST & METRICS (EXACT NOTEBOOK LOGIC)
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

    wins = (daily > 0).sum()
    losses = (daily < 0).sum()
    total_trades = wins + losses
    win_rate = round((wins / total_trades) * 100, 2) if total_trades > 0 else 0.0

    if is_benchmark:
        num_trades = 1
    else:
        num_trades = int(((df["Position"] == 1) & (df["Position"].shift(1).fillna(0) == 0)).sum())

    return {
        "Return %": round(total_return * 100, 2),
        "Annual Return %": round(annual_return * 100, 2),
        "Sharpe": round(sharpe, 2),
        "Max DD %": round(max_drawdown * 100, 2),
        "Trades": num_trades,
        "Win Rate %": win_rate,
    }


def get_period_slice(df, period_name):
    train, validation, forward, full = split_data(df)
    return {
        "Training": train,
        "Validation": validation,
        "Forward": forward,
        "Full History": full,
    }[period_name]


# ==========================================================
# STREAMLIT UI & SIDEBAR CONTROLS
# ==========================================================
st.title("STQA3013 Interactive Investment & Strategy Monitoring Dashboard")
st.caption(
    f"Group: {GROUP_ID} | Initial Capital: RM {INITIAL_CAPITAL:,} | "
    f"Risk-Free Rate: {RISK_FREE_RATE*100:.1f}% | Transaction Cost: {TRANSACTION_COST*100:.2f}% (Next-Day Execution)"
)

datasets = load_datasets()
if not datasets:
    st.error("No CSV files found in the working directory. Please check your uploaded CSV files.")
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
    options=["Training", "Validation", "Forward", "Full History"],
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
    help="Flags a risk alert if maximum drawdown breaches this negative threshold (e.g., 15% = -15.0%).",
)

RISK_LIMIT_NOTE = (
    "Why this limit: A -15% drawdown threshold flags early downside risk while remaining "
    "below severe historical equity and crypto drawdowns."
)
st.sidebar.caption(RISK_LIMIT_NOTE)

graph_choices = st.sidebar.multiselect(
    "5. Charts & Sections to Display",
    options=[
        "Price & Trading Signals",
        "Cumulative Growth Comparison",
        "Drawdown Curve",
        "EDA: Statistical Summary, Trends, Returns & Correlation",
        "Equal-Weight Portfolio (Part 9)",
        "Sensitivity Analysis (Part 10)",
    ],
    default=[
        "Price & Trading Signals",
        "Cumulative Growth Comparison",
        "Drawdown Curve",
        "Equal-Weight Portfolio (Part 9)",
    ],
)

# ==========================================================
# PRECOMPUTE ALL RESULTS (EXACT PART 5 LOOP)
# ==========================================================
all_results = []
for asset, df in datasets.items():
    train, validation, forward, _ = split_data(df)
    for s_name, s_fn in strategy_map.items():
        for p_name, p_df in [("Training", train), ("Validation", validation), ("Forward", forward)]:
            res = run_backtest(s_fn(p_df))
            m = performance_metrics(res, is_benchmark=(s_name == "Benchmark"))
            m["Asset"] = asset
            m["Strategy"] = s_name
            m["Period"] = p_name
            all_results.append(m)

results_df = pd.DataFrame(all_results)

# ==========================================================
# SINGLE-ASSET KPI CARDS, RISK ALERT & NOTEBOOK FINDINGS
# ==========================================================
period_df = get_period_slice(datasets[asset_choice], period_choice)
bt_df = run_backtest(strategy_map[strategy_choice](period_df))
metrics = performance_metrics(bt_df, is_benchmark=(strategy_choice == "Benchmark"))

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
c2.metric("Return %", f"{metrics['Return %']}%")
c3.metric("Annual Return %", f"{metrics['Annual Return %']}%")
c4.metric("Max DD %", f"{metrics['Max DD %']}%")
c5.metric("Sharpe", f"{metrics['Sharpe']}")
c6.metric("Trades | Win Rate %", f"{metrics['Trades']} | {metrics['Win Rate %']}%")

# ==========================================================
# PART 4.4 - 4.6 / PART 5 / PART 7: SINGLE-ASSET CHARTS (EXACT NOTEBOOK STYLE)
# ==========================================================
if "Price & Trading Signals" in graph_choices:
    st.markdown(f"### Price and Trading Signals ({asset_choice} {period_choice})")
    buy = (bt_df["Position"] == 1) & (bt_df["Position"].shift(1) == 0)
    sell = (bt_df["Position"] == 0) & (bt_df["Position"].shift(1) == 1)
    fig, ax = plt.subplots(figsize=(14, 6))
    ax.plot(bt_df.index, bt_df["Price"], label="Price", color="black")
    ax.scatter(bt_df.index[buy], bt_df["Price"][buy], marker="^", color="green", s=80, label="BUY")
    ax.scatter(bt_df.index[sell], bt_df["Price"][sell], marker="v", color="red", s=80, label="SELL")
    ax.set_title(f"{asset_choice} {period_choice}: Price and Trading Signals")
    ax.legend()
    st.pyplot(fig, clear_figure=True)

if "Cumulative Growth Comparison" in graph_choices:
    st.markdown(f"### Cumulative Growth Comparison ({asset_choice} {period_choice})")
    strategy_growth = (1 + bt_df["Strategy_Return"]).cumprod()
    benchmark_growth = (1 + bt_df["Return"]).cumprod()
    fig, ax = plt.subplots(figsize=(14, 6))
    ax.plot(strategy_growth, label="Strategy")
    ax.plot(benchmark_growth, "--", label="Buy & Hold")
    ax.set_title(f"{asset_choice} {period_choice}: Cumulative Growth Comparison")
    ax.legend()
    st.pyplot(fig, clear_figure=True)

if "Drawdown Curve" in graph_choices:
    st.markdown(f"### Drawdown Curve ({asset_choice} {period_choice})")
    growth = (1 + bt_df["Strategy_Return"].fillna(0)).cumprod()
    rolling_max = growth.cummax()
    drawdown = (growth - rolling_max) / rolling_max
    fig, ax = plt.subplots(figsize=(14, 6))
    ax.fill_between(drawdown.index, drawdown * 100, 0, color="red", alpha=0.3)
    ax.plot(drawdown.index, drawdown * 100, color="darkred")
    ax.set_title(f"{asset_choice} {period_choice}: Drawdown Curve")
    ax.set_ylabel("Drawdown (%)")
    ax.set_xlabel("Date")
    ax.grid(True)
    st.pyplot(fig, clear_figure=True)

# ==========================================================
# PART 2: EDA SECTION (EXACT NOTEBOOK DATA & CHARTS)
# ==========================================================
if "EDA: Statistical Summary, Trends, Returns & Correlation" in graph_choices:
    st.markdown("---")
    st.subheader("Part 2: Exploratory Data Analysis (Full History)")

    summary_stats = []
    for asset, df in datasets.items():
        daily_returns = df["Price"].pct_change().dropna()
        summary_stats.append({
            "Asset": asset,
            "Count (Days)": len(daily_returns),
            "Mean Daily Return (%)": round(daily_returns.mean() * 100, 4),
            "Annualized Mean (%)": round(daily_returns.mean() * 252 * 100, 2),
            "Std Dev Daily Return (%)": round(daily_returns.std() * 100, 4),
            "Annualized Volatility (%)": round(daily_returns.std() * np.sqrt(252) * 100, 2),
            "Min Daily Return (%)": round(daily_returns.min() * 100, 2),
            "Max Daily Return (%)": round(daily_returns.max() * 100, 2),
        })
    st.markdown("**Part 2.1: Basic Statistical Summary**")
    st.dataframe(pd.DataFrame(summary_stats), use_container_width=True, hide_index=True)

    col_eda1, col_eda2 = st.columns(2)
    with col_eda1:
        st.markdown("**Part 2.4: Cumulative Return Comparison**")
        fig, ax = plt.subplots(figsize=(10, 6))
        for asset, df in datasets.items():
            normalized = df["Price"] / df["Price"].iloc[0]
            ax.plot(normalized.index, normalized, label=asset)
        ax.legend()
        ax.set_title("Cumulative Return Comparison")
        ax.set_ylabel("Growth (Base = 1)")
        st.pyplot(fig, clear_figure=True)

    with col_eda2:
        st.markdown("**Part 2.5: Correlation Heatmap of Asset Returns**")
        returns_corr = pd.DataFrame()
        for asset, df in datasets.items():
            returns_corr[asset] = df["Price"].pct_change()
        corr_matrix = returns_corr.corr()
        fig, ax = plt.subplots(figsize=(10, 6))
        sns.heatmap(corr_matrix, annot=True, cmap="RdYlGn", center=0, linewidths=0.5, fmt=".2f", ax=ax)
        ax.set_title("Correlation Heatmap of Asset Returns")
        st.pyplot(fig, clear_figure=True)

    st.info(
        "**Part 2.6 Key EDA Findings:** Bitcoin offers the highest return potential and volatility "
        "(58.19% annualised volatility), Gold and ABF Bond ETF provide lower-volatility defensive stability, "
        "Malaysian equities (FBMKLCI, Maybank, Tenaga) show moderate risk-return profiles, FCPO reflects "
        "cyclical commodity swings, and low inter-asset correlations create strong diversification potential."
    )

# ==========================================================
# PART 5.1 / 6 / 7.1 / 7.5 / 8.1 / 8.2 / 8.3: TABLES & FINDINGS
# ==========================================================
st.markdown("---")
st.subheader(f"Performance Results Table ({period_choice})")

if period_choice in ["Training", "Validation", "Forward"]:
    filtered_summary = results_df[results_df["Period"] == period_choice][
        ["Asset", "Strategy", "Return %", "Annual Return %", "Max DD %", "Sharpe", "Trades", "Win Rate %"]
    ].sort_values(["Asset", "Strategy"])
    st.dataframe(filtered_summary, use_container_width=True, hide_index=True)
else:
    st.dataframe(
        results_df[["Asset", "Period", "Strategy", "Return %", "Annual Return %", "Max DD %", "Sharpe", "Trades", "Win Rate %"]],
        use_container_width=True,
        hide_index=True,
    )

col_eval1, col_eval2 = st.columns(2)
with col_eval1:
    st.markdown("**Part 8.1: Best Strategy per Asset (Highest Sharpe per Period)**")
    best_strategy = (
        results_df.sort_values("Sharpe", ascending=False)
        .groupby(["Asset", "Period"])
        .head(1)[["Asset", "Period", "Strategy", "Return %", "Sharpe", "Max DD %", "Win Rate %"]]
    )
    st.dataframe(best_strategy, use_container_width=True, hide_index=True)

with col_eval2:
    st.markdown("**Part 8.3: Strategy Consistency Analysis (Human Strategy: Training vs. Forward)**")
    consistency = []
    for asset in results_df["Asset"].unique():
        train_data = results_df[(results_df["Asset"] == asset) & (results_df["Period"] == "Training")]
        forward_data = results_df[(results_df["Asset"] == asset) & (results_df["Period"] == "Forward")]
        if len(train_data) > 0 and len(forward_data) > 0:
            tr_sh = train_data["Sharpe"].iloc[0]
            fw_sh = forward_data["Sharpe"].iloc[0]
            consistency.append({
                "Asset": asset,
                "Training Sharpe": tr_sh,
                "Forward Sharpe": fw_sh,
                "Difference": round(fw_sh - tr_sh, 2),
            })
    st.dataframe(pd.DataFrame(consistency), use_container_width=True, hide_index=True)

st.markdown("**Part 8.2: Period Comparison Summary (Training vs. Validation vs. Forward)**")
consistency_pivot = pd.pivot_table(
    results_df,
    values=["Return %", "Annual Return %", "Sharpe", "Max DD %", "Win Rate %"],
    index=["Asset", "Strategy"],
    columns="Period",
)
consistency_pivot.columns = [f"{metric} ({period})" for metric, period in consistency_pivot.columns]
st.dataframe(consistency_pivot.reset_index(), use_container_width=True, hide_index=True)

st.info(
    "**Key Strategy & Forward-Test Findings (Parts 7.5 & 8):** No single strategy outperforms across all "
    "assets and market regimes. Buy-and-Hold Benchmark leads on trending assets such as Gold, Maybank, and FCPO, "
    "while trend-following (Human) and momentum/mean-reversion (AI) capture strong moves in volatile Bitcoin "
    "(Forward Return: +6.15% Human, +5.13% AI vs. -5.45% Benchmark) and limit downside drawdowns when "
    "conditions turn unfavorable."
)

# ==========================================================
# PART 9: EQUAL-WEIGHT PORTFOLIO (EXACT NOTEBOOK LOGIC & FINDINGS)
# ==========================================================
if "Equal-Weight Portfolio (Part 9)" in graph_choices:
    st.markdown("---")
    st.subheader("Part 9: Equal-Weight Portfolio Construction & Performance (Full History)")

    portfolio_returns = {}
    for asset, df in datasets.items():
        df_h = human_strategy(df)
        df_h = run_backtest(df_h)
        portfolio_returns[asset] = df_h["Strategy_Return"]

    portfolio_returns_df = pd.DataFrame(portfolio_returns)
    equal_weight = portfolio_returns_df.mean(axis=1)
    equal_curve = INITIAL_CAPITAL * (1 + equal_weight).cumprod()

    portfolio_return = equal_curve.iloc[-1] / equal_curve.iloc[0] - 1
    portfolio_daily = equal_curve.pct_change().dropna()
    portfolio_sharpe = (portfolio_daily.mean() * 252 - RISK_FREE_RATE) / (portfolio_daily.std() * np.sqrt(252))
    running_max = equal_curve.cummax()
    portfolio_dd = (equal_curve - running_max) / running_max
    portfolio_max_dd = portfolio_dd.min()

    p_c1, p_c2 = st.columns([1.3, 1])
    with p_c1:
        fig, ax = plt.subplots(figsize=(12, 5))
        ax.plot(equal_curve, label="Equal Weight Portfolio")
        ax.set_title("Equal Weight Portfolio")
        ax.grid(True, alpha=0.3)
        st.pyplot(fig, clear_figure=True)

        fig2, ax2 = plt.subplots(figsize=(12, 4.5))
        ax2.fill_between(portfolio_dd.index, portfolio_dd * 100, 0, color="red", alpha=0.4)
        ax2.set_title("Portfolio Drawdown")
        ax2.set_ylabel("Drawdown (%)")
        ax2.grid(True, alpha=0.3)
        st.pyplot(fig2, clear_figure=True)

    with p_c2:
        portfolio_metrics_df = pd.DataFrame({
            "Metric": ["Portfolio Return (%)", "Portfolio Sharpe Ratio", "Portfolio Max Drawdown (%)"],
            "Value": [
                round(portfolio_return * 100, 2),
                round(portfolio_sharpe, 2),
                round(portfolio_max_dd * 100, 2),
            ],
        })
        st.markdown("**Part 9.3: Portfolio Metrics**")
        st.dataframe(portfolio_metrics_df, use_container_width=True, hide_index=True)
        st.info(
            f"**Part 9 Findings:** Combining all 7 assets equally under the Human Strategy generates a "
            f"total return of **{round(portfolio_return * 100, 2)}%**, a Sharpe Ratio of "
            f"**{round(portfolio_sharpe, 2)}**, and a Maximum Drawdown of **{round(portfolio_max_dd * 100, 2)}%**, "
            "demonstrating diversification benefits while still reflecting late-period drawdowns."
        )

# ==========================================================
# PART 10: SENSITIVITY ANALYSIS (EXACT NOTEBOOK LOGIC)
# ==========================================================
if "Sensitivity Analysis (Part 10)" in graph_choices and "FBMKLCI" in datasets:
    st.markdown("---")
    st.subheader("Part 10: Sensitivity Analysis (FBMKLCI Moving Average Parameters)")

    parameter_sets = [(40, 160), (50, 200), (60, 240)]
    sensitivity_results = []
    for fast, slow in parameter_sets:
        temp = datasets["FBMKLCI"].copy()
        temp["MA_FAST"] = temp["Price"].rolling(fast).mean()
        temp["MA_SLOW"] = temp["Price"].rolling(slow).mean()
        temp["Signal"] = np.where(temp["MA_FAST"] > temp["MA_SLOW"], 1, 0)
        temp = run_backtest(temp)
        m_sens = performance_metrics(temp, is_benchmark=False)
        sensitivity_results.append({
            "Fast": fast,
            "Slow": slow,
            "Return %": m_sens["Return %"],
            "Sharpe": m_sens["Sharpe"],
            "Max DD %": m_sens["Max DD %"],
        })
    st.dataframe(pd.DataFrame(sensitivity_results), use_container_width=True, hide_index=True)

# ==========================================================
# CLASS SUBMISSION CSV DOWNLOAD (WITH group_id)
# ==========================================================
st.markdown("---")
st.subheader("Class Submission CSV Export")

submission_rows = []
period_csv_map = {"Training": "training", "Validation": "validation", "Forward": "forward"}

for _, row in results_df.iterrows():
    s_type = row["Strategy"].lower()
    submission_rows.append({
        "group_id": GROUP_ID,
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

submission_df = pd.DataFrame(submission_rows)
st.download_button(
    label="Download Class Submission Results CSV (STQA3013_results.csv)",
    data=submission_df.to_csv(index=False).encode("utf-8"),
    file_name="STQA3013_results.csv",
    mime="text/csv",
)
