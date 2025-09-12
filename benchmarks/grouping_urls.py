import requests
from urllib.parse import urlparse
from pprint import pprint


# Function to execute SPARQL query
def execute_sparql_query():
    endpoint_url = "https://query.wikidata.org/sparql"
    query = """
    SELECT DISTINCT ?s ?o WHERE {
      ?s p:P1630/ps:P1630 ?o
    }
    """
    headers = {
        "User-Agent": "Mozilla/5.0 (X11; Ubuntu; Linux x86_64; rv:52.0) Gecko/20100101 Firefox/52.0",
        "Accept": "application/json",
    }
    response = requests.get(
        endpoint_url, headers=headers, params={"query": query, "format": "json"}
    )
    data = response.json()
    return data


def get_prefix(url):
    parsed_url = urlparse(url)
    # Break the network location part by '.'
    parts = parsed_url.netloc.split(".")
    # Common second-level domains that should be considered as one unit
    second_level_domains = {
        "co.uk",
        "com.au",
        "gov.uk",
        "ac.uk",
        "org.uk",
        "co.il",
        "co.nz",
        "com.ar",
    }

    # If the domain parts contain known second-level domains
    if len(parts) >= 3 and f"{parts[-2]}.{parts[-1]}" in second_level_domains:
        return f"{parts[-3]}.{parts[-2]}.{parts[-1]}"
    elif len(parts) >= 2:
        return f"{parts[-2]}.{parts[-1]}"
    else:
        return "other"


# Function to process data and group URLs
def group_urls(data):
    url_dict = {}
    for item in data["results"]["bindings"]:
        identifier = item["s"]["value"]
        url = item["o"]["value"]
        prefix = get_prefix(url)
        if prefix not in url_dict:
            url_dict[prefix] = []
        url_dict[prefix].append((identifier, url))
    return url_dict


data = execute_sparql_query()
grouped_urls = group_urls(data)

dict_keys = list(grouped_urls.keys())
print(len(dict_keys))

pprint(grouped_urls["dblp.org"])

print(grouped_urls["bbc.co.uk"])


def query_dictionary(url_dict, url):
    # Extract the domain key from the given URL
    domain_key = get_prefix(url)
    # Search in the dictionary for this domain key
    if domain_key in url_dict:
        return url_dict[domain_key]
    else:
        # Fallback if not found directly, might need a more complex search or handle special cases
        return None


# Full URL to test
test_url = "https://www.imdb.com/title/tt2724064/"
result = query_dictionary(grouped_urls, test_url)

if result:
    pprint(result)
else:
    print("No entries found for this URL.")
