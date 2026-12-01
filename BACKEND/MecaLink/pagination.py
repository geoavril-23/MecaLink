from rest_framework.pagination import PageNumberPagination


class FourPerPage(PageNumberPagination):
    """Toutes les listes sont découpées par le serveur : jamais plus de 4 éléments par réponse."""
    page_size = 4
    # Une page peut demander moins d'éléments (cartes très hautes), jamais plus de 4
    page_size_query_param = 'page_size'
    max_page_size = 4


def paginated_response(view, request, items, serializer_class, context=None):
    """Pagination pour les vues qui ne sont pas des listes génériques."""
    paginator = FourPerPage()
    page = paginator.paginate_queryset(items, request, view=view)
    serializer = serializer_class(page, many=True, context=context or {'request': request})
    return paginator.get_paginated_response(serializer.data)
