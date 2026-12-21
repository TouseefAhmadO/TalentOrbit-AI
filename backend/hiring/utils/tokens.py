import hashlib


def digest(token):
    return hashlib.sha256(token.encode()).hexdigest()
