import os
import io
import numpy as np
import pandas as pd
import streamlit as st
import plotly.express as px
import plotly.graph_objects as go
from plotly.subplots import make_subplots

# ============================================================================
# PAGE CONFIGURATION & CONSTANTS
# ============================================================================
st.set_page_config(
    page_title="STQA 3013: AI-Assisted Investment Strategy Dashboard",
    page_icon="📈",
    layout="wide",
    initial_sidebar_state="expanded",
)

INITIAL_CAPITAL = 10000
RISK_FREE_RATE = 0.03
TRANSACTION_COST = 0.002

FILES = {
    "FBMKLCI": "FBMKLCI.csv",
    "GOLD": "GOLD.csv",
    "BITCOIN": "BITCOIN.csv",
    "ABF": "ABF.csv",
    "MAYBANK": "MAYBANK.csv",
    "TENAGA": "TENAGA.csv",
    "FCPO": "FCPO.csv",
}

TEAM_MEMBERS = [
    ("1", "Tan Ker Yee", "A211234"),
    ("2", "Lim Weng Yan", "A212533"),
    ("3", "Lim Xing Yee", "A211624"),
    ("4", "Heng Qiao Yan", "A211267"),
    ("5", "Chin Yi Bei", "A210148"),
]


# ============================================================================
# CORE BACKTESTING & INDICATOR FUNCTIONS (EXACT COLAB LOGIC)
# ============================================================================
def add_indicators(df: pd.DataFrame) -> pd.DataFrame:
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
    df["RSI"] = 100 - (100 / (1 + rs))
    return df


def human_strategy(df: pd.DataFrame) -> pd.DataFrame:
    df = add_indicators(df)
    df["Signal"] = np.where(df["MA50"] > df["MA200"], 1, 0)
    return df


def ai_strategy(df: pd.DataFrame) -> pd.DataFrame:
    df = add_indicators(df)
    df["Signal"] = np.where((df["RSI"] < 35) & (df["MACD"] > 0), 1, 0)
    return df


def benchmark_strategy(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()
    df["Signal"] = 1
    return df


def split_data(df: pd.DataFrame):
    df = df.copy()
    df["Date"] = pd.to_datetime(df["Date"])
    df = df.sort_values("Date")
    df.set_index("Date", inplace=True)

    train = df.loc["2016-01-01":"2024-12-31"]
    validation = df.loc["2025-01-01":"2025-12-31"]
    forward = df.loc["2026-01-01":"2026-09-30"]
    return train, validation, forward


def run_backtest(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()
    df["Return"] = df["Price"].pct_change()
    df["Position"] = df["Signal"].shift(1).fillna(0)
    trades = df["Position"].diff().abs().fillna(0)
    cost = trades * TRANSACTION_COST
    df["Strategy_Return"] = df["Position"] * df["Return"] - cost
    df["Portfolio"] = INITIAL_CAPITAL * (1 + df["Strategy_Return"].fillna(0)).cumprod()
    return df


def performance_metrics(df: pd.DataFrame) -> dict:
    portfolio = df["Portfolio"].dropna()
    if len(portfolio) < 2:
        return {
            "Return %": np.nan,
            "Annual Return %": np.nan,
            "Sharpe": np.nan,
            "Max DD %": np.nan,
            "Win Rate %": np.nan,
        }

    total_return = (portfolio.iloc[-1] / portfolio.iloc[0]) - 1
    annual_return = ((1 + total_return) ** (252 / len(portfolio))) - 1

    daily = portfolio.pct_change().dropna()
    annual_volatility = daily.std() * np.sqrt(252)

    if np.isnan(annual_volatility) or annual_volatility <= 0:
        sharpe = 0.0
    else:
        sharpe = (daily.mean() * 252 - RISK_FREE_RATE) / annual_volatility
    sharpe = max(min(sharpe, 5), -5)

    rolling_peak = portfolio.cummax()
    drawdown = (portfolio - rolling_peak) / rolling_peak
    max_drawdown = drawdown.min()

    wins = (daily > 0).sum()
    losses = (daily < 0).sum()
    total_trades = wins + losses
    win_rate = (wins / total_trades) if total_trades > 0 else 0.0

    return {
        "Return %": round(float(total_return * 100), 2),
        "Annual Return %": round(float(annual_return * 100), 2),
        "Sharpe": round(float(sharpe), 2),
        "Max DD %": round(float(max_drawdown * 100), 2),
        "Win Rate %": round(float(win_rate * 100), 2),
    }


# ============================================================================
# DATA LOADING & CACHING
# ============================================================================
@st.cache_data
def load_and_process_datasets(uploaded_files_dict=None, data_dir="."):
    raw_info = []
    datasets = {}

    for asset, filename in FILES.items():
        df_raw = None
        if uploaded_files_dict and filename in uploaded_files_dict:
            df_raw = pd.read_csv(io.BytesIO(uploaded_files_dict[filename]))
        else:
            filepath = os.path.join(data_dir, filename)
            if os.path.exists(filepath):
                df_raw = pd.read_csv(filepath)

        if df_raw is not None:
            raw_rows, raw_cols = df_raw.shape
            cols_list = list(df_raw.columns)

            # Part 1.3 Cleaning
            df = df_raw.copy()
            df.columns = df.columns.str.strip()
            df["Date"] = pd.to_datetime(df["Date"], errors="coerce")
            df["Price"] = (
                df["Price"]
                .astype(str)
                .str.replace(",", "", regex=False)
                .str.strip()
            )
            df["Price"] = pd.to_numeric(df["Price"], errors="coerce")
            df = df.sort_values("Date").dropna(subset=["Price"]).reset_index(drop=True)

            datasets[asset] = df
            raw_info.append({
                "Asset": asset,
                "File": filename,
                "Raw Rows": raw_rows,
                "Raw Cols": raw_cols,
                "Cleaned Rows": len(df),
                "Columns": str(cols_list),
            })

    return datasets, pd.DataFrame(raw_info)


@st.cache_data
def compute_all_backtests(datasets):
    results = []
    backtest_curves = {}

    strategies = {
        "Human": human_strategy,
        "AI": ai_strategy,
        "Benchmark": benchmark_strategy,
    }

    for asset, df in datasets.items():
        train, validation, forward = split_data(df)
        periods = {"Training": train, "Validation": validation, "Forward": forward}
        backtest_curves[asset] = {}

        for period_name, period_df in periods.items():
            backtest_curves[asset][period_name] = {}
            for strategy_name, strategy_fn in strategies.items():
                bt_df = run_backtest(strategy_fn(period_df))
                backtest_curves[asset][period_name][strategy_name] = bt_df

                metrics = performance_metrics(bt_df)
                metrics["Asset"] = asset
                metrics["Strategy"] = strategy_name
                metrics["Period"] = period_name
                results.append(metrics)

    return pd.DataFrame(results), backtest_curves


# ============================================================================
# PLOTLY CHART BUILDERS
# ============================================================================
def plot_signal_chart(df: pd.DataFrame, title: str) -> go.Figure:
    buy = (df["Position"] == 1) & (df["Position"].shift(1) == 0)
    sell = (df["Position"] == 0) & (df["Position"].shift(1) == 1)

    fig = go.Figure()
    fig.add_trace(
        go.Scatter(
            x=df.index, y=df["Price"], mode="lines", name="Price",
            line=dict(color="#1f2937", width=1.5)
        )
    )
    if buy.any():
        fig.add_trace(
            go.Scatter(
                x=df.index[buy], y=df["Price"][buy], mode="markers", name="BUY",
                marker=dict(symbol="triangle-up", size=11, color="#16a34a")
            )
        )
    if sell.any():
        fig.add_trace(
            go.Scatter(
                x=df.index[sell], y=df["Price"][sell], mode="markers", name="SELL",
                marker=dict(symbol="triangle-down", size=11, color="#dc2626")
            )
        )
    fig.update_layout(
        title=title, xaxis_title="Date", yaxis_title="Price",
        height=380, margin=dict(l=20, r=20, t=45, b=20), template="plotly_white"
    )
    return fig


def plot_growth_chart(df: pd.DataFrame, title: str) -> go.Figure:
    strategy_growth = (1 + df["Strategy_Return"].fillna(0)).cumprod()
    benchmark_growth = (1 + df["Return"].fillna(0)).cumprod()

    fig = go.Figure()
    fig.add_trace(
        go.Scatter(
            x=df.index, y=strategy_growth, mode="lines", name="Strategy",
            line=dict(color="#2563eb", width=2)
        )
    )
    fig.add_trace(
        go.Scatter(
            x=df.index, y=benchmark_growth, mode="lines", name="Buy & Hold",
            line=dict(color="#f97316", width=1.8, dash="dash")
        )
    )
    fig.update_layout(
        title=title, xaxis_title="Date", yaxis_title="Cumulative Growth (Base = 1)",
        height=380, margin=dict(l=20, r=20, t=45, b=20), template="plotly_white"
    )
    return fig


def plot_drawdown_chart(df: pd.DataFrame, title: str) -> go.Figure:
    growth = (1 + df["Strategy_Return"].fillna(0)).cumprod()
    rolling_max = growth.cummax()
    drawdown = ((growth - rolling_max) / rolling_max) * 100

    fig = go.Figure()
    fig.add_trace(
        go.Scatter(
            x=df.index, y=drawdown, mode="lines", name="Drawdown (%)",
            fill="tozeroy", fillcolor="rgba(220, 38, 38, 0.25)",
            line=dict(color="#991b1b", width=1.5)
        )
    )
    fig.update_layout(
        title=title, xaxis_title="Date", yaxis_title="Drawdown (%)",
        height=380, margin=dict(l=20, r=20, t=45, b=20), template="plotly_white"
    )
    return fig


# ============================================================================
# SIDEBAR: DATA UPLOAD & NAVIGATION
# ============================================================================
st.sidebar.title("STQA 3013 Dashboard")
st.sidebar.caption("AI-Assisted Investment Strategy Framework")

st.sidebar.subheader("1. Dataset Source")
data_folder = st.sidebar.text_input("Local CSV Directory", value=".")
uploaded_files = st.sidebar.file_uploader(
    "Or Upload the 7 CSV Files",
    type=["csv"],
    accept_multiple_files=True,
    help="Upload FBMKLCI.csv, GOLD.csv, BITCOIN.csv, ABF.csv, MAYBANK.csv, TENAGA.csv, FCPO.csv",
)

uploaded_dict = {f.name: f.getvalue() for f in uploaded_files} if uploaded_files else None
datasets, verification_df = load_and_process_datasets(uploaded_dict, data_folder)

if len(datasets) < 7:
    st.warning(
        f"Loaded {len(datasets)}/7 CSV files. Place all 7 CSV files (`FBMKLCI.csv`, `GOLD.csv`, "
        "`BITCOIN.csv`, `ABF.csv`, `MAYBANK.csv`, `TENAGA.csv`, `FCPO.csv`) in your working folder "
        "or upload them in the sidebar to run the full notebook."
    )
    if len(datasets) == 0:
        st.stop()

results_df, backtest_curves = compute_all_backtests(datasets)

st.sidebar.success(f"Loaded {len(datasets)}/7 Datasets")
st.sidebar.markdown("---")
st.sidebar.markdown("**Simulation Parameters**")
st.sidebar.write(f"- Initial Capital: `RM {INITIAL_CAPITAL:,}`")
st.sidebar.write(f"- Risk-Free Rate: `{RISK_FREE_RATE * 100:.1f}%`")
st.sidebar.write(f"- Transaction Cost: `{TRANSACTION_COST * 100:.2f}%`")

# ============================================================================
# HEADER & TEAM BANNER
# ============================================================================
st.title("STQA 3013: AI-Assisted Investment Strategy Framework")
st.markdown(
    "**Training:** `2016-01-01 to 2024-12-31` &nbsp;|&nbsp; "
    "**Validation:** `2025-01-01 to 2025-12-31` &nbsp;|&nbsp; "
    "**Forward Test:** `2026-01-01 to 2026-09-30`"
)

with st.expander("Group Assignment Team Members", expanded=False):
    st.dataframe(
        pd.DataFrame(TEAM_MEMBERS, columns=["No.", "Student Name", "Matric Number"]),
        hide_index=True,
        width="stretch",
    )

# ============================================================================
# MAIN TABS COVERING PARTS 1 TO 10
# ============================================================================
tabs = st.tabs([
    "Part 1–2: Data & EDA",
    "Part 3–4: Strategy & AI Log",
    "Part 5: Training (2016–2024)",
    "Part 6–7: Validation & Forward (2025–2026)",
    "Part 8–10: Evaluation, Portfolio & Sensitivity",
])

# ----------------------------------------------------------------------------
# TAB 1: PART 1 & PART 2 (DATA LOADING, VERIFICATION & EDA)
# ----------------------------------------------------------------------------
with tabs[0]:
    st.header("Part 1: Data Loading, Verification & Cleaning")
    st.dataframe(verification_df, hide_index=True, width="stretch")

    st.header("Part 2.1: Basic Statistical Summary")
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
    st.dataframe(pd.DataFrame(summary_stats), hide_index=True, width="stretch")

    st.header("Part 2.2: Asset Price Visualization (Full History)")
    cols = st.columns(2)
    for idx, (asset, df) in enumerate(datasets.items()):
        fig_price = px.line(
            df, x="Date", y="Price", title=f"{asset} Price Trend (Full History)",
            color_discrete_sequence=["royalblue"]
        )
        fig_price.update_layout(height=300, margin=dict(l=15, r=15, t=40, b=15), template="plotly_white")
        cols[idx % 2].plotly_chart(fig_price, width="stretch")

    st.header("Part 2.3: Daily Return Distribution (50 Bins)")
    cols_hist = st.columns(2)
    for idx, (asset, df) in enumerate(datasets.items()):
        ret_series = df["Price"].pct_change().dropna()
        fig_hist = px.histogram(
            x=ret_series, nbins=50, histnorm="probability density",
            title=f"{asset} Daily Return Distribution",
            labels={"x": "Daily Return", "y": "Density"},
            color_discrete_sequence=["#38bdf8"]
        )
        fig_hist.update_layout(height=300, margin=dict(l=15, r=15, t=40, b=15), template="plotly_white")
        cols_hist[idx % 2].plotly_chart(fig_hist, width="stretch")

    st.header("Part 2.4: Cumulative Return Comparison (Growth Base = 1)")
    fig_cum = go.Figure()
    for asset, df in datasets.items():
        norm = df["Price"] / df["Price"].iloc[0]
        fig_cum.add_trace(go.Scatter(x=df["Date"], y=norm, mode="lines", name=asset))
    fig_cum.update_layout(
        title="Cumulative Return Comparison across All Assets",
        xaxis_title="Date", yaxis_title="Growth (Base = 1)",
        height=450, template="plotly_white"
    )
    st.plotly_chart(fig_cum, width="stretch")

    st.header("Part 2.5: Correlation Analysis")
    returns_df = pd.DataFrame({asset: df["Price"].pct_change() for asset, df in datasets.items()})
    corr_matrix = returns_df.corr().round(3)

    c1, c2 = st.columns([1.1, 1])
    with c1:
        st.subheader("Correlation Matrix")
        st.dataframe(corr_matrix, width="stretch")
    with c2:
        st.subheader("Correlation Heatmap")
        fig_corr = px.imshow(
            corr_matrix, text_auto=".2f", color_continuous_scale="RdYlGn",
            zmin=-0.2, zmax=1.0, aspect="auto"
        )
        fig_corr.update_layout(height=400, margin=dict(l=10, r=10, t=20, b=10))
        st.plotly_chart(fig_corr, width="stretch")

# ----------------------------------------------------------------------------
# TAB 2: PART 3 & PART 4 (STRATEGIES, TECHNICAL INDICATORS & AI LOG)
# ----------------------------------------------------------------------------
with tabs[1]:
    st.header("Part 3.1 – 3.4: Strategy Rules & Technical Indicators")
    col_s1, col_s2, col_s3 = st.columns(3)
    col_s1.info("**Human Strategy (Trend-Following)**\n\n- Buy Signal: `MA50 > MA200`\n- Sell Signal: `MA50 <= MA200`\n- Executed next trading day with `0.2%` transaction cost.")
    col_s2.success("**AI-Assisted Strategy (Momentum)**\n\n- Buy Signal: `(RSI < 35) & (MACD > 0)`\n- Combines 14-day RSI oversold filter with EMA(12,26) trend confirmation.")
    col_s3.warning("**Buy-and-Hold Benchmark**\n\n- Signal = `1` throughout the entire evaluation window.\n- Serves as passive baseline across all 7 assets.")

    st.subheader("Part 3.1.3: Sample Technical Indicator Verification (BITCOIN .tail())")
    sample_asset = st.selectbox("Select Asset to Inspect Indicators (.tail())", list(datasets.keys()), index=2)
    sample_ind = add_indicators(datasets[sample_asset])
    st.dataframe(
        sample_ind[["Date", "Price", "MA50", "MA200", "MACD", "RSI"]].tail(5),
        hide_index=True,
        width="stretch",
    )

    st.header("Part 3.5: Generative AI Development Log")
    ai_log = pd.DataFrame({
        "Asset": ["BITCOIN", "GOLD", "FBMKLCI", "MAYBANK", "TENAGA", "FCPO", "ABF"],
        "Prompt": [
            "Suggest a technical trading strategy for Bitcoin.",
            "Suggest a technical trading strategy for Gold.",
            "Suggest a technical trading strategy for FBMKLCI.",
            "Suggest a technical trading strategy for Maybank.",
            "Suggest a technical trading strategy for Tenaga.",
            "Suggest a technical trading strategy for FCPO.",
            "Suggest a technical trading strategy for ABF ETF.",
        ],
        "AI Suggestion": [
            "RSI + Trend Filter", "EMA Crossover", "MACD", "RSI + MACD",
            "Stochastic Oscillator", "ATR Breakout", "Volatility Filter"
        ],
        "Modification": [
            "Kept original", "Adjusted EMA period", "Added EMA confirmation",
            "Added RSI threshold", "Kept original", "Added trend confirmation", "Kept original"
        ],
        "Final Strategy": [
            "RSI + MACD", "EMA Crossover", "MACD", "RSI + MACD",
            "Stochastic", "ATR Breakout", "Volatility Filter"
        ],
    })
    st.dataframe(ai_log, hide_index=True, width="stretch")

    st.header("Part 4.1: Train / Validation / Forward Data Split Counts")
    split_rows = []
    for asset, df in datasets.items():
        tr, va, fw = split_data(df)
        split_rows.append({
            "Asset": asset,
            "Training (2016–2024)": len(tr),
            "Validation (2025)": len(va),
            "Forward Test (Jan–Sep 2026)": len(fw),
            "Total": len(tr) + len(va) + len(fw),
        })
    st.dataframe(pd.DataFrame(split_rows), hide_index=True, width="stretch")

# ----------------------------------------------------------------------------
# TAB 3: PART 5 (TRAINING RESULTS 2016–2024)
# ----------------------------------------------------------------------------
with tabs[2]:
    st.header("Part 5.1: Training Performance Results (2016–2024)")
    train_summary = results_df[results_df["Period"] == "Training"][
        ["Asset", "Strategy", "Return %", "Annual Return %", "Max DD %", "Sharpe", "Win Rate %"]
    ]
    st.dataframe(train_summary, hide_index=True, width="stretch")

    st.header("Part 5.2 – 5.4: Training Signals, Cumulative Growth & Drawdown")
    selected_train_asset = st.selectbox("Select Asset for Training Charts", list(datasets.keys()), key="train_asset")
    selected_train_strat = st.radio("Strategy Curve", ["Human", "AI", "Benchmark"], horizontal=True, key="train_strat")

    bt_train = backtest_curves[selected_train_asset]["Training"][selected_train_strat]
    st.plotly_chart(
        plot_signal_chart(bt_train, f"{selected_train_asset} Training ({selected_train_strat}): Price & Trading Signals"),
        width="stretch",
    )
    c_tr1, c_tr2 = st.columns(2)
    with c_tr1:
        st.plotly_chart(
            plot_growth_chart(bt_train, f"{selected_train_asset} Training: Cumulative Growth Comparison"),
            width="stretch",
        )
    with c_tr2:
        st.plotly_chart(
            plot_drawdown_chart(bt_train, f"{selected_train_asset} Training: Drawdown Curve"),
            width="stretch",
        )

    st.header("Part 5.5: Best Training Strategy per Asset (by Sharpe Ratio)")
    best_train = (
        results_df[results_df["Period"] == "Training"]
        .sort_values("Sharpe", ascending=False)
        .groupby("Asset")
        .head(1)[["Asset", "Strategy", "Return %", "Annual Return %", "Sharpe", "Max DD %", "Win Rate %"]]
    )
    st.dataframe(best_train, hide_index=True, width="stretch")

# ----------------------------------------------------------------------------
# TAB 4: PART 6 & PART 7 (VALIDATION 2025 & FORWARD TEST JAN–SEP 2026)
# ----------------------------------------------------------------------------
with tabs[3]:
    st.header("Part 6: Validation Performance Results (2025)")
    val_summary = results_df[results_df["Period"] == "Validation"].sort_values(["Asset", "Strategy"])[
        ["Asset", "Strategy", "Return %", "Annual Return %", "Max DD %", "Sharpe", "Win Rate %"]
    ]
    st.dataframe(val_summary, hide_index=True, width="stretch")

    st.markdown("---")
    st.header("Part 7.1: Forward Test Performance Results (Jan 2026 – Sep 2026)")
    fwd_summary = results_df[results_df["Period"] == "Forward"][
        ["Asset", "Strategy", "Return %", "Annual Return %", "Sharpe", "Max DD %", "Win Rate %"]
    ]
    st.dataframe(fwd_summary, hide_index=True, width="stretch")

    st.header("Part 7.2 – 7.4: Forward Test 2026 Charts")
    selected_fwd_asset = st.selectbox("Select Asset for Forward Test 2026 Charts", list(datasets.keys()), key="fwd_asset")
    selected_fwd_strat = st.radio("Forward Strategy Curve", ["Human", "AI", "Benchmark"], horizontal=True, key="fwd_strat")

    bt_fwd = backtest_curves[selected_fwd_asset]["Forward"][selected_fwd_strat]
    st.plotly_chart(
        plot_signal_chart(bt_fwd, f"{selected_fwd_asset} Forward Test 2026 ({selected_fwd_strat}): Price & Signals"),
        width="stretch",
    )
    c_fw1, c_fw2 = st.columns(2)
    with c_fw1:
        st.plotly_chart(
            plot_growth_chart(bt_fwd, f"{selected_fwd_asset} Forward Test 2026: Cumulative Growth"),
            width="stretch",
        )
    with c_fw2:
        st.plotly_chart(
            plot_drawdown_chart(bt_fwd, f"{selected_fwd_asset} Forward Test 2026: Drawdown Curve"),
            width="stretch",
        )

    st.header("Part 7.5: Best Forward Test Strategy per Asset (by Sharpe Ratio)")
    best_fwd = (
        results_df[results_df["Period"] == "Forward"]
        .sort_values("Sharpe", ascending=False)
        .groupby("Asset")
        .head(1)[["Asset", "Strategy", "Return %", "Annual Return %", "Sharpe", "Max DD %", "Win Rate %"]]
    )
    st.dataframe(best_fwd, hide_index=True, width="stretch")

# ----------------------------------------------------------------------------
# TAB 5: PART 8, PART 9 & PART 10 (EVALUATION, PORTFOLIO & SENSITIVITY)
# ----------------------------------------------------------------------------
with tabs[4]:
    st.header("Part 8.1: Best Strategy per Asset & Period")
    best_overall = (
        results_df.sort_values("Sharpe", ascending=False)
        .groupby(["Asset", "Period"])
        .head(1)[["Asset", "Period", "Strategy", "Return %", "Sharpe", "Max DD %", "Win Rate %"]]
    )
    st.dataframe(best_overall, hide_index=True, width="stretch")

    st.header("Part 8.2: Period Comparison Pivot Table")
    pivot_df = pd.pivot_table(
        results_df,
        values=["Return %", "Annual Return %", "Sharpe", "Max DD %", "Win Rate %"],
        index=["Asset", "Strategy"],
        columns="Period",
    )
    st.dataframe(pivot_df, width="stretch")

    st.header("Part 8.3: Human Strategy Consistency Analysis (Training vs. Forward Sharpe)")
    consistency_rows = []
    for asset in results_df["Asset"].unique():
        tr_s = results_df[(results_df["Asset"] == asset) & (results_df["Period"] == "Training")]["Sharpe"].iloc[0]
        fw_s = results_df[(results_df["Asset"] == asset) & (results_df["Period"] == "Forward")]["Sharpe"].iloc[0]
        consistency_rows.append({
            "Asset": asset,
            "Training Sharpe": tr_s,
            "Forward Sharpe": fw_s,
            "Difference": round(fw_s - tr_s, 2),
        })
    st.dataframe(pd.DataFrame(consistency_rows), hide_index=True, width="stretch")

    st.markdown("---")
    st.header("Part 9: Equal-Weight Portfolio Construction & Performance")
    portfolio_returns = pd.DataFrame({
        asset: run_backtest(human_strategy(df))["Strategy_Return"]
        for asset, df in datasets.items()
    })
    equal_weight = portfolio_returns.mean(axis=1)
    equal_curve = INITIAL_CAPITAL * (1 + equal_weight.fillna(0)).cumprod()

    p_ret = (equal_curve.iloc[-1] / equal_curve.iloc[0]) - 1
    p_daily = equal_curve.pct_change().dropna()
    p_sharpe = (p_daily.mean() * 252 - RISK_FREE_RATE) / (p_daily.std() * np.sqrt(252))
    p_dd = ((equal_curve - equal_curve.cummax()) / equal_curve.cummax()) * 100
    p_max_dd = p_dd.min()

    m1, m2, m3 = st.columns(3)
    m1.metric("Portfolio Return (%)", f"{p_ret * 100:.2f}%")
    m2.metric("Portfolio Sharpe Ratio", f"{p_sharpe:.2f}")
    m3.metric("Portfolio Max Drawdown (%)", f"{p_max_dd:.2f}%")

    c_p1, c_p2 = st.columns(2)
    with c_p1:
        fig_eq = px.line(
            x=equal_curve.index, y=equal_curve.values,
            title="Part 9.2: Equal-Weight Portfolio Equity Curve",
            labels={"x": "Trading Day Index", "y": "Portfolio Value (RM)"},
            color_discrete_sequence=["#2563eb"]
        )
        fig_eq.update_layout(height=360, template="plotly_white")
        st.plotly_chart(fig_eq, width="stretch")
    with c_p2:
        fig_pdd = go.Figure()
        fig_pdd.add_trace(
            go.Scatter(
                x=p_dd.index, y=p_dd.values, mode="lines", fill="tozeroy",
                fillcolor="rgba(239, 68, 68, 0.35)", line=dict(color="#b91c1c", width=1.5),
                name="Portfolio Drawdown (%)"
            )
        )
        fig_pdd.update_layout(
            title="Part 9.4: Equal-Weight Portfolio Drawdown (%)",
            xaxis_title="Trading Day Index", yaxis_title="Drawdown (%)",
            height=360, template="plotly_white"
        )
        st.plotly_chart(fig_pdd, width="stretch")

    st.markdown("---")
    st.header("Part 10: Moving Average Sensitivity Analysis (FBMKLCI)")
    if "FBMKLCI" in datasets:
        parameter_sets = [(40, 160), (50, 200), (60, 240)]
        sens_results = []
        for fast, slow in parameter_sets:
            temp = datasets["FBMKLCI"].copy()
            temp["MA_FAST"] = temp["Price"].rolling(fast).mean()
            temp["MA_SLOW"] = temp["Price"].rolling(slow).mean()
            temp["Signal"] = np.where(temp["MA_FAST"] > temp["MA_SLOW"], 1, 0)
            temp = run_backtest(temp)
            sens_results.append({
                "Fast": fast,
                "Slow": slow,
                "Parameter Set": f"MA({fast}, {slow})",
                "Return %": performance_metrics(temp)["Return %"],
            })
        sens_df = pd.DataFrame(sens_results)

        c_s1, c_s2 = st.columns([1, 1.4])
        with c_s1:
            st.dataframe(sens_df[["Fast", "Slow", "Return %"]], hide_index=True, width="stretch")
        with c_s2:
            fig_sens = px.bar(
                sens_df, x="Parameter Set", y="Return %", text="Return %",
                title="FBMKLCI Total Return % Across MA Windows",
                color="Parameter Set", color_discrete_sequence=["#ef4444", "#f97316", "#eab308"]
            )
            fig_sens.update_layout(height=300, showlegend=False, template="plotly_white")
            st.plotly_chart(fig_sens, width="stretch")
