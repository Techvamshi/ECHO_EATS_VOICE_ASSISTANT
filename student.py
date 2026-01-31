import pandas as pd
import numpy as np

input_file = "/Users/amithkarthikmalasani/Downloads/studenn_pass_score_gt_30.xlsx"

output_file = "/Users/amithkarthikmalasani/Downloads/studenn_sorted_desc_totalScore.xlsx"

df = pd.read_excel(input_file)

df["totalScore"] = pd.to_numeric(df["totalScore"], errors="coerce")

sorted_df = df.sort_values(by="totalScore", ascending=False)

sorted_df = sorted_df.reset_index(drop=True)

sorted_df.to_excel(output_file, index=False)

print("Output file", output_file)
