from skelett.access import Permission


class CustomerPermission(Permission):
    READ = "customer.read"
    WRITE = "customer.write"
    REMOVE = "customer.remove"
