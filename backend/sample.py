import nltk
from collections import Counter
nltk.download("punkt", quiet=True)
nltk.download("punkt_tab", quiet=True)
text = """Natural Language Processing helps computers understand human language.
Language data can be cleaned, tokenized and analysed.
Tokenization is an important first step in text processing."""
sentences = nltk.sent_tokenize(text)
print("SENTENCES:")
for i, sentence in enumerate(sentences, 1):
    print(i, sentence)
tokens = nltk.word_tokenize(text)
words = [w.lower() for w in tokens if w.isalpha()]
freq = Counter(words)
print("\nWORD TOKENS:", words)
print("\nWORD FREQUENCIES:")
for word, count in freq.most_common():
    print(f"{word}: {count}")
print("\nTOTAL TOKENS:", len(words))
print("UNIQUE WORDS:", len(freq))
print("\n Name : Tanishq Baghel ")
print ("Roll NO : 05129802024")
